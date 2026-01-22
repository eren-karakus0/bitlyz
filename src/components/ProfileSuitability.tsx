'use client';

import type { RiskLevel } from '../types';

interface ProfileSuitabilityProps {
  risk: RiskLevel;
}

export default function ProfileSuitability({ risk }: ProfileSuitabilityProps): React.JSX.Element {
  const suitable: string[] = [];
  const notSuitable: string[] = [];

  if (risk === 'low') {
    suitable.push('Uzun vadeli düşünenler');
    suitable.push('Düşük risk arayanlar');
    notSuitable.push('Kısa vadeli sert hareket bekleyenler');
  } else if (risk === 'medium') {
    suitable.push('Orta risk alabilenler');
    suitable.push('Fiyat dalgalanmalarına toleransı olanlar');
    notSuitable.push('Ani hareketlerden rahatsız olanlar');
    notSuitable.push('Kesin kazanç beklentisi olanlar');
  } else {
    suitable.push('Risk toleransı yüksek olanlar');
    suitable.push('Kısa vadeli dalgalanmayı yönetebilenler');
    notSuitable.push('Düşük risk arayanlar');
    notSuitable.push('Ani düşüşlerde panikleyenler');
    notSuitable.push('Kısa sürede kesin kazanç bekleyenler');
  }

  return (
    <div className="card">
      <div className="h2">Bu coin kimler için uygun?</div>
      <ul className="muted" style={{ marginTop: 6, marginBottom: 10 }}>
        {suitable.map((t) => (
          <li key={t} style={{ marginLeft: 18 }}>
            {t}
          </li>
        ))}
      </ul>

      <div className="sep" />

      <div className="h2" style={{ marginBottom: 6 }}>
        Kimler için uygun değil?
      </div>
      <ul className="muted" style={{ marginTop: 6 }}>
        {notSuitable.map((t) => (
          <li key={t} style={{ marginLeft: 18 }}>
            {t}
          </li>
        ))}
      </ul>
      <div className="muted" style={{ marginTop: 10 }}>
        Bu bölüm rehber amaçlıdır; yatırım tavsiyesi değildir.
      </div>
    </div>
  );
}
