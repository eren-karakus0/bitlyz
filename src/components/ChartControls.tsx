'use client';

interface ChartControlsProps {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onReset: () => void;
    zoom: number;
}

export default function ChartControls({
    onZoomIn,
    onZoomOut,
    onReset,
    zoom,
}: ChartControlsProps): React.JSX.Element {
    return (
        <div className="chart-controls">
            <button
                className="chart-btn"
                onClick={onZoomIn}
                disabled={zoom >= 10}
                title="Yakınlaştır (Mouse Wheel Up)"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M7 4v6M4 7h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            </button>

            <button
                className="chart-btn"
                onClick={onZoomOut}
                disabled={zoom <= 1}
                title="Uzaklaştır (Mouse Wheel Down)"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M4 7h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            </button>

            <button
                className="chart-btn"
                onClick={onReset}
                disabled={zoom === 1}
                title="Sıfırla"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path
                        d="M2 8a6 6 0 0112 0M14 8a6 6 0 01-12 0"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                    <path d="M2 5v3h3M14 11v-3h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            </button>

            {zoom > 1 && (
                <div className="zoom-indicator">
                    {zoom.toFixed(1)}x
                </div>
            )}
        </div>
    );
}
