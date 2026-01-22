'use client';

import { TREND_THRESHOLDS, SIGNIFICANT_CHANGE_24H } from '../constants';
import { fmtPct } from '../lib/format';

interface ChartInsightProps {
  periodChangePct: number;
  change24Pct: number | null;
  volatilityLabel?: string | null;
  volumeLabel?: string | null;
}

function pickTrend(change: number): string {
  if (change > TREND_THRESHOLDS.UP) return 'yükseliş';
  if (change < TREND_THRESHOLDS.DOWN) return 'düşüş';
  return 'yatay';
}

export default function ChartInsight({
  periodChangePct,
  change24Pct,
  volatilityLabel,
  volumeLabel,
}: ChartInsightProps): React.JSX.Element {
  const trend = pickTrend(periodChangePct);
  const volText = volatilityLabel ? volatilityLabel.toLowerCase() : 'bilinmiyor';
  const voluText = volumeLabel ? volumeLabel.toLowerCase() : 'bilinmiyor';

  let sentence = `Bu periyotta fiyat genel olarak ${trend} eğiliminde. Oynaklık ${volText}, hacim ${voluText}.`;

  if (change24Pct !== null && Math.abs(change24Pct) >= SIGNIFICANT_CHANGE_24H) {
    sentence = `Son 24 saatte sert bir hareket var (${change24Pct > 0 ? '+' : ''
      }${change24Pct.toFixed(2)}%). Periyot genelinde fiyat ${fmtPct(periodChangePct)}. Oynaklık ${volText}.`;
  }

  return (
    <div className="card">
      <div className="h2">Grafik ne anlatıyor?</div>
      <div className="muted">{sentence}</div>
    </div>
  );
}
