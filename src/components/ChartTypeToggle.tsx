'use client';

interface ChartTypeToggleProps {
    chartType: 'line' | 'candlestick';
    onChange: (type: 'line' | 'candlestick') => void;
}

export default function ChartTypeToggle({
    chartType,
    onChange,
}: ChartTypeToggleProps): React.JSX.Element {
    return (
        <div className="chart-type-toggle">
            <button
                className={`toggle-btn ${chartType === 'line' ? 'active' : ''}`}
                onClick={() => onChange('line')}
                title="Çizgi Grafik"
            >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path
                        d="M2 14L6 10L10 12L16 6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <circle cx="6" cy="10" r="1.5" fill="currentColor" />
                    <circle cx="10" cy="12" r="1.5" fill="currentColor" />
                    <circle cx="16" cy="6" r="1.5" fill="currentColor" />
                </svg>
                <span>Çizgi</span>
            </button>

            <button
                className={`toggle-btn ${chartType === 'candlestick' ? 'active' : ''}`}
                onClick={() => onChange('candlestick')}
                title="Mum Grafik"
            >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    {/* Candlestick icon */}
                    <line x1="4" y1="3" x2="4" y2="15" stroke="currentColor" strokeWidth="1" />
                    <rect x="2.5" y="6" width="3" height="6" fill="currentColor" />

                    <line x1="9" y1="2" x2="9" y2="16" stroke="currentColor" strokeWidth="1" />
                    <rect x="7.5" y="5" width="3" height="8" stroke="currentColor" strokeWidth="1" fill="none" />

                    <line x1="14" y1="4" x2="14" y2="14" stroke="currentColor" strokeWidth="1" />
                    <rect x="12.5" y="7" width="3" height="4" fill="currentColor" />
                </svg>
                <span>Mum</span>
            </button>
        </div>
    );
}
