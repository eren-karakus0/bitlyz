'use client';

import { SIGNIFICANT_CHANGE_24H } from '../constants';
import type { Tone } from '../types';

interface EventReasonsProps {
  periodChangePct: number;
  change24Pct: number | null;
  volumeRatio: number | null;
  moodLabel?: string | null;
  moodTone?: Tone;
}

export default function EventReasons({
  periodChangePct,
  change24Pct,
  volumeRatio,
  moodLabel,
  moodTone,
}: EventReasonsProps): React.JSX.Element {
  const items: string[] = [];

  if (change24Pct !== null && Math.abs(change24Pct) >= SIGNIFICANT_CHANGE_24H) {
    items.push(
      `Son 24 saatte sert fiyat hareketi var (${change24Pct > 0 ? '+' : ''}${change24Pct.toFixed(
        2
      )}%).`
    );
  }

  if (volumeRatio !== null) {
    if (volumeRatio >= 2.0)
      items.push('Hacimde çok belirgin artış var; haber/olay etkisi görülebilir.');
    else if (volumeRatio >= 1.6)
      items.push('Hacimde sıra dışı artış var; piyasa ilgisi yükselmiş olabilir.');
    else if (volumeRatio <= 0.6) items.push('Hacim zayıf; fiyat hareketleri daha kırılgan olabilir.');
  }

  if (moodLabel) {
    if (moodTone === 'bad') items.push(`Genel piyasa duygu durumu zayıf (${moodLabel}).`);
    else if (moodTone === 'good') items.push(`Genel piyasa duygu durumu güçlü (${moodLabel}).`);
    else items.push(`Genel piyasa duygu durumu dengeli (${moodLabel}).`);
  }

  if (periodChangePct >= 15)
    items.push('Periyot genelinde güçlü yükseliş var; trend takip eden alımlar etkili olabilir.');
  else if (periodChangePct <= -15)
    items.push('Periyot genelinde belirgin düşüş var; satış baskısı öne çıkıyor olabilir.');

  if (items.length === 0) {
    items.push('Belirgin bir sıra dışı sinyal yok; hareketler normal dalgalanma içinde olabilir.');
  }

  return (
    <div className="card">
      <div className="h2">Bu hareket neyle ilişkili olabilir?</div>
      <ul className="muted" style={{ marginTop: 6, paddingLeft: 18 }}>
        {items.slice(0, 4).map((t, i) => (
          <li key={i} style={{ marginBottom: 6 }}>
            {t}
          </li>
        ))}
      </ul>
      <div className="muted" style={{ marginTop: 10 }}>
        Not: Bu bölüm olası açıklamalar sunar; kesin sebep belirtmez.
      </div>
    </div>
  );
}
