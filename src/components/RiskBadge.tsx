'use client';

import type { RiskLevel } from '../types';

interface RiskBadgeProps {
  risk: RiskLevel;
}

export default function RiskBadge({ risk }: RiskBadgeProps): React.JSX.Element {
  const label = risk === 'low' ? 'Düşük Risk' : risk === 'medium' ? 'Orta Risk' : 'Yüksek Risk';
  const color =
    risk === 'low' ? 'var(--good)' : risk === 'medium' ? 'var(--mid)' : 'var(--bad)';

  return (
    <span
      style={{
        border: `1px solid ${color}`,
        color,
        borderRadius: 999,
        padding: '4px 10px',
        fontSize: 12,
        fontWeight: 900,
      }}
    >
      {label}
    </span>
  );
}
