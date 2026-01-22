'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import SvgBarChart from './SvgBarChart';
import CandlestickChart from './CandlestickChart';
import RiskBadge from './RiskBadge';
import ChartInsight from './ChartInsight';
import EventReasons from './EventReasons';
import ProfileSuitability from './ProfileSuitability';
import { fmtPct, fmtUSD, fmtUSDbig } from '../lib/format';
import { DEFAULTS, RISK_THRESHOLDS } from '../constants';
import type { CoinData, SearchItem, RiskLevel, Tone, PricePoint } from '../types';
import ComparisonSection from './ComparisonSection';
import ComparisonChart from './ComparisonChart';
import NewsFeed from './NewsFeed';
import PortfolioSimulator from './PortfolioSimulator';
import { exportToCSV } from '../lib/export';

const toneClass = (t: Tone): string => (t === 'good' ? 'good' : t === 'bad' ? 'bad' : 'mid');

function riskFromScore(score: number | null | undefined): RiskLevel {
  const s = Number(score ?? 0);
  if (s >= RISK_THRESHOLDS.LOW) return 'low';
  if (s >= RISK_THRESHOLDS.MEDIUM) return 'medium';
  return 'high';
}

export default function Dashboard(): React.JSX.Element {
  const [coinText, setCoinText] = useState<string>(DEFAULTS.COIN);
  const [days, setDays] = useState<number>(DEFAULTS.DAYS);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CoinData | null>(null);
  const [suggest, setSuggest] = useState<SearchItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [compData, setCompData] = useState<{ id: string; symbol: string; prices: PricePoint[] }[] | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [chartStyle, setChartStyle] = useState<'candle' | 'area'>('candle');
  const tRef = useRef<NodeJS.Timeout | null>(null);

  async function load(id: string, d: number): Promise<void> {
    setLoading(true);
    setErrorMsg(null);
    try {
      const r = await fetch(`/api/dashboard?coin=${encodeURIComponent(id)}&days=${d}`);
      if (!r.ok) {
        const errData = await r.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${r.status}`);
      }
      const j = (await r.json()) as CoinData;
      if (!j || !j.ok) throw new Error('Geçersiz veri formatı');
      setData(j);
      setCompData(null); // Reset comparison when loading new main coin
      setIsComparing(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(DEFAULTS.COIN, DEFAULTS.DAYS);
  }, []);

  async function handleCompare(coinId: string, symbol: string) {
    if (!data) return;
    if (isComparing && compData && compData.length >= 5) { // 1 base + 4 comparison
      setErrorMsg('Maksimum 4 coin kıyaslayabilirsiniz.');
      return;
    }

    setLoading(true);
    try {
      // Get all current symbols + new one
      const currentCoins = compData ? compData.map(c => `${c.id}:${c.symbol}`).join(',') : `${data.coinId}:${data.symbol}`;
      const targetCoins = `${currentCoins},${coinId}:${symbol}`;

      const resp = await fetch(`/api/comparison?coins=${targetCoins}&days=${days}`);
      const json = await resp.json();
      if (json.ok) {
        setCompData(json.data);
        setIsComparing(true);
      } else {
        throw new Error(json.error || 'Kıyaslama verisi alınamadı');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleRemoveCompare(coinId: string) {
    if (!compData || !data) return;
    const filtered = compData.filter(c => c.id !== coinId);
    if (filtered.length <= 1) {
      setCompData(null);
      setIsComparing(false);
    } else {
      setCompData(filtered);
    }
  }

  useEffect(() => {
    const q = coinText.trim();
    if (q.length < DEFAULTS.MIN_SEARCH_LENGTH) {
      setSuggest([]);
      return;
    }
    if (tRef.current) clearTimeout(tRef.current);
    tRef.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const j = (await r.json()) as { coins: SearchItem[] };
        setSuggest(j.coins || []);
      } catch {
        setSuggest([]);
      }
    }, DEFAULTS.SEARCH_DEBOUNCE_MS);
    return () => {
      if (tRef.current) clearTimeout(tRef.current);
    };
  }, [coinText]);

  const title = useMemo(() => (data?.name ? `${data.name} (${data.symbol})` : '-'), [data]);

  const risk = useMemo<RiskLevel>(() => riskFromScore(data?.score), [data]);

  return (
    <div>
      <div className="topbar">
        <div className="brand">Bitlyz</div>
        <div className="muted">Coin Dashboard</div>
        <div style={{ flex: 1 }} />

        <div className="muted">Coin:</div>
        <div style={{ position: 'relative' }}>
          <input
            className="input"
            value={coinText}
            onChange={(e) => setCoinText(e.target.value)}
            placeholder="Coin ara: bitcoin, ethereum, solana..."
          />
          {suggest.length > 0 && (
            <div className="sugg">
              {suggest.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setCoinText(s.id);
                    setSuggest([]);
                  }}
                >
                  <div style={{ fontWeight: 900 }}>
                    {s.name} <span className="muted">({s.symbol.toUpperCase()})</span>
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {s.id}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="muted">Periyot:</div>
        <select className="select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={1}>1g</option>
          <option value={7}>7g</option>
          <option value={30}>30g</option>
          <option value={90}>3A</option>
          <option value={365}>1Y</option>
          <option value={3650}>Hepsi</option>
        </select>

        <button
          className="btn"
          disabled={loading}
          onClick={() => void load(coinText.trim().toLowerCase(), days)}
        >
          {loading ? 'Yükleniyor...' : 'GETİR'}
        </button>
      </div>

      {errorMsg && (
        <div className="card" style={{ borderColor: 'var(--down)', color: 'var(--down)', textAlign: 'center', padding: 20 }}>
          <div className="h2" style={{ color: 'var(--down)' }}>Hata Oluştu</div>
          <p>{errorMsg}</p>
          <button className="btn" onClick={() => void load(coinText, days)}>Tekrar Dene</button>
        </div>
      )}

      <div className="grid">
        {/* LEFT */}
        <div>
          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div className="h1">{title}</div>
                  {data?.score != null && <RiskBadge risk={risk} />}
                </div>
                <div className="muted">
                  Piyasa: KRİPTO • Periyot: {data?.periodDays ?? days} gün
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div className="muted">Fiyat</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>
                  {data ? fmtUSD(data.priceUsd, 2) : '—'}
                </div>
                <div className="muted">24s: {data ? fmtPct(data.change24Pct) : '—'}</div>
              </div>
            </div>

            <div className="sep" />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div className="h2">Fiyat Grafiği</div>
                <div className="muted">
                  Açılış: {data ? fmtUSD(data.openUsd, 2) : '—'} • Kapanış:{' '}
                  {data ? fmtUSD(data.closeUsd, 2) : '—'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div className="badge-group" style={{ display: 'flex', gap: 4 }}>
                  <button
                    className={`badge ${chartStyle === 'candle' ? 'active' : ''}`}
                    style={{ cursor: 'pointer', padding: '4px 10px' }}
                    onClick={() => setChartStyle('candle')}
                  >
                    MUM
                  </button>
                  <button
                    className={`badge ${chartStyle === 'area' ? 'active' : ''}`}
                    style={{ cursor: 'pointer', padding: '4px 10px' }}
                    onClick={() => setChartStyle('area')}
                  >
                    ALAN
                  </button>
                </div>
                {data && (
                  <button
                    className="badge"
                    style={{ cursor: 'pointer', padding: '4px 10px', background: 'var(--bg-card)', borderColor: 'var(--border)' }}
                    onClick={() => exportToCSV(data.symbol, data.prices)}
                  >
                    CSV İNDİR
                  </button>
                )}
                <span className="badge">Değişim: {data ? fmtPct(data.periodChangePct) : '—'}</span>
              </div>
            </div>

            <div>
              {isComparing && compData ? (
                <ComparisonChart data={compData} />
              ) : data?.prices?.length && data.prices.length > 1 ? (
                <CandlestickChart data={data.prices} style={chartStyle} />
              ) : (
                <div className="muted">Grafik hazırlanıyor…</div>
              )}
            </div>

            <div className="sep" />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div className="h2">Hacim Grafiği</div>
                <div className="muted">Ortalama çizgisi dahil • anormal barlar daha belirgin</div>
              </div>
              <span className={'badge ' + toneClass(data?.volumeTone ?? 'mid')}>
                Hacim: {data?.volumeLabel ?? '—'}
                {data?.volumeRatio ? ` • ${Number(data.volumeRatio).toFixed(2)}x` : ''}
              </span>
            </div>

            <div className="volsvg" style={{ color: 'var(--vol)' }}>
              {data?.volumes?.length && data.volumes.length > 1 ? (
                <SvgBarChart data={data.volumes} />
              ) : (
                <div className="muted">Grafik hazırlanıyor…</div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div>
          <div className="card">
            <div className="h2">Bu coin ne?</div>
            <div className="muted">{data?.projectSummary ?? '—'}</div>

            <div style={{ marginTop: 20 }}>
              <ComparisonSection
                baseCoin={data?.symbol || 'BTC'}
                onCompare={handleCompare}
                onRemove={handleRemoveCompare}
                comparedCoins={compData ? compData.slice(1).map(c => ({ id: c.id, symbol: c.symbol })) : []}
              />
            </div>

            <div className="sep" />

            <div className="row3">
              <div className="kv">
                <div className="k">Kuruluş</div>
                <div className="v">{data?.genesisDate ?? '—'}</div>
              </div>
              <div className="kv">
                <div className="k">Market Cap</div>
                <div className="v">{fmtUSDbig(data?.marketCapUsd)}</div>
              </div>
              <div className="kv">
                <div className="k">24s Hacim</div>
                <div className="v">{fmtUSDbig(data?.volume24Usd)}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="h2">Skor</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 28, fontWeight: 900 }}>
                {data ? data.score : '—'} / 100
              </div>
              <div className="muted">Karar destek skorudur. Yatırım tavsiyesi değildir.</div>
            </div>
            <div className="chips">
              {data?.tags?.map((t, i) => (
                <span key={i} className={'chip ' + toneClass(t.tone)}>
                  {t.k}: {t.v}
                </span>
              ))}
            </div>
          </div>

          {data && (
            <ChartInsight
              periodChangePct={Number(data.periodChangePct ?? 0)}
              change24Pct={data.change24Pct ?? null}
              volatilityLabel={data?.stress?.volatility?.label ?? null}
              volumeLabel={data?.volumeLabel ?? null}
            />
          )}

          {data && (
            <EventReasons
              periodChangePct={Number(data.periodChangePct ?? 0)}
              change24Pct={data.change24Pct ?? null}
              volumeRatio={data.volumeRatio ?? null}
              moodLabel={data?.stress?.mood?.label ?? null}
              moodTone={data?.stress?.mood?.tone ?? 'mid'}
            />
          )}

          {data && <ProfileSuitability risk={risk} />}

          <div className="card">
            <div className="h2">Korku • Stres • Risk</div>
            <table className="table">
              <tbody>
                <tr>
                  <th>Volatilite Stresi</th>
                  <td
                    className={toneClass(data?.stress?.volatility?.tone ?? 'mid')}
                    style={{ fontWeight: 900 }}
                  >
                    {data?.stress?.volatility?.label ?? '—'}
                  </td>
                </tr>
                <tr>
                  <th>Hacim Stresi</th>
                  <td
                    className={toneClass(data?.stress?.volume?.tone ?? 'mid')}
                    style={{ fontWeight: 900 }}
                  >
                    {data?.stress?.volume?.label ?? '—'}
                  </td>
                </tr>
                <tr>
                  <th>Piyasa Duygusu (Genel)</th>
                  <td
                    className={toneClass(data?.stress?.mood?.tone ?? 'mid')}
                    style={{ fontWeight: 900 }}
                  >
                    {data?.stress?.mood?.label ?? '—'}
                  </td>
                </tr>
                <tr>
                  <th>Genel Risk</th>
                  <td
                    className={toneClass(data?.stress?.overall?.tone ?? 'mid')}
                    style={{ fontWeight: 900 }}
                  >
                    {data?.stress?.overall?.label ?? '—'}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="muted" style={{ marginTop: 8 }}>
              Bu göstergeler karar destek amaçlıdır; yatırım tavsiyesi değildir.
            </div>
          </div>

          <div className="card">
            <div className="h2">Finansal Özet</div>
            <table className="table">
              <tbody>
                <tr>
                  <th>FDV</th>
                  <td>{fmtUSDbig(data?.fdvUsd)}</td>
                </tr>
                <tr>
                  <th>Circulating Supply</th>
                  <td>
                    {data?.circSupply ? Number(data.circSupply).toLocaleString('en-US') : '—'}
                  </td>
                </tr>
                <tr>
                  <th>Max Supply</th>
                  <td>{data?.maxSupply ? Number(data.maxSupply).toLocaleString('en-US') : '—'}</td>
                </tr>
                <tr>
                  <th>ATH Uzaklık</th>
                  <td>{fmtPct(data?.athDistPct)}</td>
                </tr>
                <tr>
                  <th>ATL'den</th>
                  <td>{fmtPct(data?.atlDistPct)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {data && <NewsFeed symbol={data.symbol} />}

          {data && (
            <PortfolioSimulator
              coinId={data.coinId}
              symbol={data.symbol}
              currentPrice={data.priceUsd}
            />
          )}
        </div>
      </div>

      <div className="muted" style={{ marginTop: 14 }}>
        Bu site yatırım tavsiyesi değildir.
      </div>
    </div>
  );
}
