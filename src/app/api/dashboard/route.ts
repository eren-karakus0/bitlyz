import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { cgSearch, cgCoin, cgMarketChart, ccHist, bin24h, fearGreed } from '../../../lib/providers';
import { shortText } from '../../../lib/format';
import {
    pct,
    stdevReturns,
    momentumPct,
    volumeToneFromRatio,
    stressLabelFromVol,
    stressLabelFromVolumeTone,
    projectStrength,
    computeScore,
} from '../../../lib/analytics';
import { logger } from '../../../lib/logger';
import { APIError } from '../../../types/errors';
import { DEFAULTS, RISK_THRESHOLDS, TREND_THRESHOLDS } from '../../../constants';
import type { PricePoint, VolumePoint, ScoreTag, Tone } from '../../../types';

function num(x: unknown): number | null {
    const n = Number(x);
    return Number.isFinite(n) ? n : null;
}

function ageYears(genesis: string | null): number | null {
    if (!genesis) return null;
    const dt = new Date(genesis);
    if (isNaN(dt.getTime())) return null;
    const years = (Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    return Math.max(0, years);
}

interface ResolvedCoin {
    coinId: string;
    name: string;
    symbol: string;
}

async function resolveCoinId(input: string): Promise<ResolvedCoin> {
    const q = input.trim().toLowerCase();
    if (!q) return { coinId: DEFAULTS.COIN, name: 'Bitcoin', symbol: 'BTC' };
    if (q === 'btc' || q === 'bitcoin') return { coinId: 'bitcoin', name: 'Bitcoin', symbol: 'BTC' };
    if (q === 'eth' || q === 'ethereum')
        return { coinId: 'ethereum', name: 'Ethereum', symbol: 'ETH' };

    try {
        const r = await cgSearch(q);
        const coins = r.coins || [];
        const exact = coins.find((c) => String(c.id).toLowerCase() === q);
        const best = exact || coins[0];
        if (best) {
            return {
                coinId: best.id,
                name: best.name,
                symbol: String(best.symbol || '').toUpperCase(),
            };
        }
    } catch (error) {
        logger.warn('Coin resolution failed, using fallback', { input, error });
    }

    const sym = q.replace(/[^a-z]/g, '').slice(0, 6).toUpperCase() || 'BTC';
    return { coinId: q, name: q.toUpperCase(), symbol: sym };
}

function synthSeries(
    days: number,
    price: number
): { prices: PricePoint[]; volumes: VolumePoint[] } {
    const n = Math.max(10, Math.min(200, days * 4));
    const now = Date.now();
    const step = Math.floor((days * 24 * 60 * 60 * 1000) / n);
    const outP: PricePoint[] = [];
    const outV: VolumePoint[] = [];
    let p = price || 1;

    for (let i = 0; i < n; i++) {
        const t = now - (n - 1 - i) * step;
        const noise = (Math.sin(i / 7) + Math.cos(i / 11)) * 0.002;
        p = p * (1 + noise);
        outP.push({ t, v: p });
        outV.push({ t, v: Math.max(0, p * 1000 * (1 + Math.abs(noise) * 10)) });
    }

    return { prices: outP, volumes: outV };
}

export async function GET(req: Request): Promise<NextResponse> {
    try {
        const u = new URL(req.url);
        const input = u.searchParams.get('coin') || DEFAULTS.COIN;
        const days = Math.max(1, Math.min(90, Number(u.searchParams.get('days') || DEFAULTS.DAYS)));

        const notes: string[] = [];

        logger.info('Dashboard request', { coin: input, days });

        const resolved = await resolveCoinId(String(input));

        let cg: Awaited<ReturnType<typeof cgCoin>> | null = null;
        try {
            cg = await cgCoin(resolved.coinId);
        } catch (error) {
            if (error instanceof APIError) {
                logger.warn('CoinGecko coin data failed', { coinId: resolved.coinId, error: error.message });
            }
            notes.push('CoinGecko proje verisi alınamadı (yedek moda geçildi).');
        }

        const name = cg?.name || resolved.name;
        const symbol = cg?.symbol ? String(cg.symbol).toUpperCase() : resolved.symbol;

        let prices: PricePoint[] = [];
        let volumes: VolumePoint[] = [];
        let chartSource: 'coingecko' | 'cryptocompare' | 'synthetic' = 'coingecko';

        try {
            const ch = await cgMarketChart(resolved.coinId, days);
            prices = (ch?.prices || [])
                .map((p) => ({ t: Number(p[0]), v: Number(p[1]) }))
                .filter((x) => Number.isFinite(x.t) && Number.isFinite(x.v));
            volumes = (ch?.total_volumes || [])
                .map((p) => ({ t: Number(p[0]), v: Number(p[1]) }))
                .filter((x) => Number.isFinite(x.t) && Number.isFinite(x.v));

            if (prices.length < 2) throw new Error('cg_empty');
        } catch (error) {
            chartSource = 'cryptocompare';
            notes.push('CoinGecko grafik verisi alınamadı, CryptoCompare yedeği kullanıldı.');

            try {
                const cc = await ccHist(days, symbol);
                const d = cc?.Data?.Data || [];
                prices = d
                    .map((x) => ({ t: Number(x.time) * 1000, v: Number(x.close) }))
                    .filter((x) => Number.isFinite(x.t) && Number.isFinite(x.v));
                volumes = d
                    .map((x) => ({ t: Number(x.time) * 1000, v: Number(x.volumeto || x.volumefrom || 0) }))
                    .filter((x) => Number.isFinite(x.t) && Number.isFinite(x.v));

                if (prices.length < 2) throw new Error('cc_empty');
            } catch (ccError) {
                chartSource = 'synthetic';
                notes.push('Harici kaynaklar geçici yanıt vermedi, sentetik seri gösteriliyor.');
                logger.warn('All chart sources failed, using synthetic data', {
                    coinId: resolved.coinId,
                    error: ccError,
                });
                const s = synthSeries(days, num(cg?.market_data?.current_price?.usd) || 1);
                prices = s.prices;
                volumes = s.volumes;
            }
        }

        const priceUsd = num(cg?.market_data?.current_price?.usd) ?? (prices.length ? prices[prices.length - 1]?.v ?? 0 : 0);
        const desc = cg?.description?.en || '';
        const projectSummary = desc
            ? shortText(desc, 520)
            : 'Bu coin için proje açıklaması sınırlı olabilir (yedek mod).';

        const marketCapUsd = num(cg?.market_data?.market_cap?.usd);
        const volume24Usd = num(cg?.market_data?.total_volume?.usd);
        const circSupply = num(cg?.market_data?.circulating_supply);
        const maxSupply = num(cg?.market_data?.max_supply);
        const fdvUsd = num(cg?.market_data?.fully_diluted_valuation?.usd);
        const athUsd = num(cg?.market_data?.ath?.usd);
        const atlUsd = num(cg?.market_data?.atl?.usd);
        const athDistPct = athUsd && priceUsd ? ((priceUsd / athUsd) - 1) * 100 : null;
        const atlDistPct = atlUsd && priceUsd ? ((priceUsd / atlUsd) - 1) * 100 : null;

        const pVals = prices.map((p) => p.v);
        const openUsd = pVals[0] ?? priceUsd;
        const closeUsd = pVals[pVals.length - 1] ?? priceUsd;
        const periodChangePct = pct(openUsd, closeUsd);

        const vol = stdevReturns(pVals);
        const mom = momentumPct(pVals);

        let volumeRatio: number | null = null;
        if (volumes.length > 3) {
            const avg = volumes.reduce((a, b) => a + b.v, 0) / volumes.length;
            const lastV = volumes[volumes.length - 1]?.v ?? 0;
            volumeRatio = avg > 0 && lastV > 0 ? lastV / avg : null;
        }

        const volStatus = volumeToneFromRatio(volumeRatio);

        let moodLabel: string | null = 'Alınamadı';
        let moodTone: Tone = 'mid';
        try {
            const fg = await fearGreed();
            const v = num(fg?.data?.[0]?.value);
            const cls = (fg?.data?.[0]?.value_classification || '').toString();
            moodLabel = v !== null ? `${v} (${cls})` : cls || 'Alınamadı';
            moodTone = v !== null ? (v < 25 ? 'bad' : 'mid') : 'mid';
        } catch (error) {
            logger.warn('Fear & Greed data unavailable', { error });
            notes.push('Piyasa duygu verisi alınamadı.');
        }

        const years = ageYears(cg?.genesis_date ?? null);
        const proj = projectStrength(marketCapUsd, years);

        const score = computeScore({
            trend: periodChangePct,
            mom,
            vol,
            volumeTone: volStatus.tone,
            projTone: proj.tone === 'good' ? 'good' : 'mid',
        });

        const tags: ScoreTag[] = [
            {
                k: 'Trend',
                v: periodChangePct > TREND_THRESHOLDS.UP ? '↑' : periodChangePct < TREND_THRESHOLDS.DOWN ? '↓' : '→',
                tone: periodChangePct > TREND_THRESHOLDS.UP ? 'good' : periodChangePct < TREND_THRESHOLDS.DOWN ? 'bad' : 'mid',
            },
            {
                k: 'Momentum',
                v: mom > 0.8 ? 'Güçlü' : mom < -0.8 ? 'Zayıf' : 'Orta',
                tone: mom > 0.8 ? 'good' : mom < -0.8 ? 'bad' : 'mid',
            },
            {
                k: 'Risk',
                v: vol < 0.03 ? 'Düşük' : vol < 0.06 ? 'Orta' : 'Yüksek',
                tone: vol < 0.03 ? 'good' : vol < 0.06 ? 'mid' : 'bad',
            },
            {
                k: 'Hacim',
                v: volStatus.label,
                tone: volStatus.tone,
            },
            {
                k: 'Proje Gücü',
                v: proj.label,
                tone: proj.tone,
            },
        ];

        const volStress = stressLabelFromVol(vol);
        const volumeStress = stressLabelFromVolumeTone(volStatus.tone);
        const overall =
            score >= RISK_THRESHOLDS.LOW
                ? { label: 'Düşük', tone: 'good' as const }
                : score >= RISK_THRESHOLDS.MEDIUM
                    ? { label: 'Orta', tone: 'mid' as const }
                    : { label: 'Orta-Yüksek', tone: 'bad' as const };

        let change24Pct = num(cg?.market_data?.price_change_percentage_24h);
        let binOk = false;
        try {
            const b = await bin24h(symbol);
            binOk = true;
            const c = num(b?.priceChangePercent);
            if (c !== null) change24Pct = c;
        } catch (error) {
            logger.debug('Binance 24h data unavailable', { symbol, error });
        }

        const conclusion = `Seçilen periyotta ${name} için fiyat değişimi ${periodChangePct >= 0 ? '+' : ''
            }${periodChangePct.toFixed(2)}%. Hacim durumu ${volStatus.label.toLowerCase()} seviyededir. Risk seviyesi ${volStress.label.toLowerCase()} görünmektedir. (Yatırım tavsiyesi değildir.)`;

        logger.info('Dashboard response generated', {
            coinId: resolved.coinId,
            chartSource,
            score,
            notesCount: notes.length,
        });

        return NextResponse.json(
            {
                ok: true,
                meta: {
                    resolvedInput: String(input),
                    resolvedCoinId: resolved.coinId,
                    chartSource,
                    sources: {
                        coingecko: !!cg,
                        cryptocompare: chartSource === 'cryptocompare',
                        synthetic: chartSource === 'synthetic',
                        binance: binOk,
                        alternative: true,
                    },
                    notes,
                },
                coinId: resolved.coinId,
                name,
                symbol,
                periodDays: days,
                projectSummary,
                genesisDate: cg?.genesis_date ?? null,
                priceUsd,
                openUsd,
                closeUsd,
                periodChangePct,
                change24Pct,
                marketCapUsd,
                volume24Usd,
                circSupply,
                maxSupply,
                fdvUsd,
                athUsd,
                atlUsd,
                athDistPct,
                atlDistPct,
                prices,
                volumes,
                volumeRatio,
                volumeLabel: volStatus.label,
                volumeTone: volStatus.tone,
                score,
                tags,
                stress: {
                    volatility: volStress,
                    volume: volumeStress,
                    mood: { label: moodLabel, tone: moodTone },
                    overall,
                },
                conclusion,
            },
            { status: 200 }
        );
    } catch (err: any) {
        console.error('CRITICAL API ERROR:', err);
        return NextResponse.json(
            { ok: false, error: err?.message || 'Unknown error' },
            { status: 500 }
        );
    }
}
