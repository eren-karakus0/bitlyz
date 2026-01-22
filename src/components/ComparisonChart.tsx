'use client';

import { useMemo, useState, useRef } from 'react';
import { dayLabel } from '../lib/format';

interface PricePoint {
    t: number;
    v: number;
}

interface ComparisonChartProps {
    data: { id: string; symbol: string; prices: PricePoint[] }[];
}

const COLORS = ['var(--accent)', 'var(--good)', 'var(--mid)', 'var(--down)', 'var(--vol)'];

export default function ComparisonChart({ data }: ComparisonChartProps) {
    const [hoverIdx, setHoverIdx] = useState<number | null>(null);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const wrapRef = useRef<HTMLDivElement>(null);

    const normalizedData = useMemo(() => {
        return data.map(coin => {
            if (coin.prices.length === 0) return { ...coin, normalized: [] };
            const firstPrice = coin.prices[0]?.v;
            if (firstPrice === undefined || firstPrice === 0) return { ...coin, normalized: [] };
            return {
                ...coin,
                normalized: coin.prices.map(p => ({
                    t: p.t,
                    v: ((p.v - firstPrice) / firstPrice) * 100 // % change from start
                }))
            };
        });
    }, [data]);

    const { min, max } = useMemo(() => {
        let minVal = 0;
        let maxVal = 0;

        normalizedData.forEach((coin) => {
            coin.normalized.forEach(p => {
                if (p.v < minVal) minVal = p.v;
                if (p.v > maxVal) maxVal = p.v;
            });
        });

        // Add padding
        const range = maxVal - minVal;
        return { min: minVal - range * 0.1, max: maxVal + range * 0.1 };
    }, [normalizedData]);

    const getSmoothPath = (points: { x: number; y: number }[]) => {
        if (points.length < 2) return '';
        let d = `M ${points[0].x} ${points[0].y}`;

        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i];
            const p1 = points[i + 1];
            const cp1x = p0.x + (p1.x - p0.x) / 2;
            d += ` C ${cp1x} ${p0.y}, ${cp1x} ${p1.y}, ${p1.x} ${p1.y}`;
        }
        return d;
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!wrapRef.current || normalizedData.length === 0 || normalizedData[0].normalized.length === 0) return;
        const rect = wrapRef.current.getBoundingClientRect();
        const xPercent = (e.clientX - rect.left) / rect.width;
        const count = normalizedData[0].normalized.length;
        const idx = Math.round(xPercent * (count - 1));
        const clampedIdx = Math.max(0, Math.min(count - 1, idx));

        setHoverIdx(clampedIdx);
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    };

    if (data.length === 0) return null;

    return (
        <div
            className="chartWrap"
            ref={wrapRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverIdx(null)}
            style={{ position: 'relative' }}
        >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
                <defs>
                    {normalizedData.map((_, i) => (
                        <linearGradient key={`grad-${i}`} id={`grad-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor={COLORS[i % COLORS.length]} stopOpacity="0.8" />
                            <stop offset="100%" stopColor={COLORS[i % COLORS.length]} stopOpacity="0" />
                        </linearGradient>
                    ))}
                </defs>

                {/* Horizontal Grid */}
                {[0, 25, 50, 75, 100].map((y) => (
                    <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="var(--grid)" strokeWidth="0.1" opacity="0.3" />
                ))}

                {normalizedData.map((coin, idx) => {
                    if (coin.normalized.length < 2) return null;
                    const color = COLORS[idx % COLORS.length];

                    const points = coin.normalized.map((p, i) => ({
                        x: (i / (coin.normalized.length - 1)) * 100,
                        y: 100 - ((p.v - min) / (max - min || 1)) * 100
                    }));

                    const path = getSmoothPath(points);
                    const areaPath = `${path} L 100 100 L 0 100 Z`;

                    return (
                        <g key={coin.id}>
                            <path
                                d={areaPath}
                                fill={`url(#grad-${idx})`}
                                opacity="0.1"
                                style={{ pointerEvents: 'none' }}
                            />
                            <path
                                d={path}
                                fill="none"
                                stroke={color}
                                strokeWidth="0.8"
                                strokeLinecap="round"
                                style={{ transition: 'stroke-width 0.2s', pointerEvents: 'none' }}
                            />
                            {hoverIdx !== null && (
                                <circle
                                    cx={points[hoverIdx].x}
                                    cy={points[hoverIdx].y}
                                    r="0.8"
                                    fill={color}
                                    stroke="var(--bg)"
                                    strokeWidth="0.2"
                                />
                            )}
                        </g>
                    );
                })}

                {hoverIdx !== null && (
                    <line
                        x1={(hoverIdx / (normalizedData[0].normalized.length - 1)) * 100}
                        x2={(hoverIdx / (normalizedData[0].normalized.length - 1)) * 100}
                        y1="0"
                        y2="100"
                        stroke="var(--muted)"
                        strokeWidth="0.1"
                        strokeDasharray="1,1"
                    />
                )}
            </svg>

            {hoverIdx !== null && (
                <div
                    className="tooltip enhanced"
                    style={{
                        left: mousePos.x,
                        top: mousePos.y,
                        position: 'absolute',
                        transform: 'translate(-50%, -100%)',
                        marginTop: -10,
                        zIndex: 100,
                        pointerEvents: 'none'
                    }}
                >
                    <div className="tooltip-date">
                        {dayLabel(normalizedData[0].normalized[hoverIdx].t)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {normalizedData.map((coin, idx) => {
                            const val = coin.normalized[hoverIdx]?.v;
                            if (val === undefined) return null;
                            return (
                                <div key={coin.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: COLORS[idx % COLORS.length] }} />
                                        <span>{coin.symbol.toUpperCase()}</span>
                                    </div>
                                    <span style={{ fontWeight: 900, color: val >= 0 ? 'var(--good)' : 'var(--down)' }}>
                                        {val >= 0 ? '+' : ''}{val.toFixed(2)}%
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="axis" style={{ marginTop: 10 }}>
                <span className="muted">% {min.toFixed(1)}</span>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {data.map((coin, idx) => (
                        <div key={coin.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[idx % COLORS.length] }} />
                            <span style={{ fontSize: 11, fontWeight: 700 }}>{coin.symbol.toUpperCase()}</span>
                        </div>
                    ))}
                </div>
                <span className="muted">% {max.toFixed(1)}</span>
            </div>
        </div>
    );
}
