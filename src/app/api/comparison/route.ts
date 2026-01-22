import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { cgMarketChart, ccHist } from '../../../lib/providers';
import { logger } from '../../../lib/logger';
import { DEFAULTS } from '../../../constants';
import type { PricePoint } from '../../../types';

async function fetchCoinData(id: string, symbol: string, days: number) {
    try {
        const ch = await cgMarketChart(id, days);
        const prices = (ch?.prices || [])
            .map((p) => ({ t: Number(p[0]), v: Number(p[1]) }))
            .filter((x) => Number.isFinite(x.t) && Number.isFinite(x.v));

        if (prices.length > 0) return prices;
    } catch (error) {
        logger.warn(`CoinGecko failed for ${id}, trying CryptoCompare`, { error });
    }

    try {
        const cc = await ccHist(days, symbol.toUpperCase());
        const d = cc?.Data?.Data || [];
        const prices = d
            .map((x) => ({ t: Number(x.time) * 1000, v: Number(x.close) }))
            .filter((x) => Number.isFinite(x.t) && Number.isFinite(x.v));

        return prices;
    } catch (error) {
        logger.error(`All sources failed for ${symbol}`, { error });
        return [];
    }
}

export async function GET(req: Request): Promise<NextResponse> {
    try {
        const u = new URL(req.url);
        const coinsParam = u.searchParams.get('coins') || '';
        const days = Math.max(1, Math.min(90, Number(u.searchParams.get('days') || DEFAULTS.DAYS)));

        const internalCoins = coinsParam.split(',').map(c => c.trim()).filter(Boolean);
        if (internalCoins.length === 0) {
            return NextResponse.json({ ok: false, error: 'No coins specified' }, { status: 400 });
        }

        const results = await Promise.all(
            internalCoins.map(async (coinStr) => {
                // simple split for id:symbol if provided, else assume coinStr is id and we need symbol
                // for now, let's assume the user sends id:symbol or we fallback
                const [id, symbol] = coinStr.includes(':') ? coinStr.split(':') : [coinStr, coinStr];
                const prices = await fetchCoinData(id || coinStr, symbol || coinStr, days);
                return { id, symbol, prices };
            })
        );

        return NextResponse.json({ ok: true, data: results }, { status: 200 });
    } catch (err: any) {
        logger.error('Comparison API error', err);
        return NextResponse.json({ ok: false, error: err?.message || 'Unknown error' }, { status: 500 });
    }
}
