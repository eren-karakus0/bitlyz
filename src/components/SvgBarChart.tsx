'use client';

import { useMemo, useRef, useState } from 'react';
import { dayLabel, fmtUSDbig } from '../lib/format';
import type { VolumePoint } from '../types';

interface Tip {
    x: number;
    y: number;
    i: number;
}

function clamp(n: number, a: number, b: number): number {
    return Math.max(a, Math.min(b, n));
}

interface SvgBarChartProps {
    data: VolumePoint[];
}

export default function SvgBarChart({ data }: SvgBarChartProps): React.JSX.Element {
    const [tip, setTip] = useState<Tip | null>(null);
    const [hoveredBar, setHoveredBar] = useState<number | null>(null);
    const wrapRef = useRef<HTMLDivElement | null>(null);

    const vals = useMemo(() => data.map((d) => d.v), [data]);
    const max = useMemo(() => Math.max(...vals), [vals]);
    const avg = useMemo(() => vals.reduce((a, b) => a + b, 0) / (vals.length || 1), [vals]);

    // Y-axis labels for volume
    const yLabels = useMemo(() => {
        const step = max / 4;
        return [
            { value: max, y: 0 },
            { value: max - step, y: 25 },
            { value: max - step * 2, y: 50 },
            { value: max - step * 3, y: 75 },
            { value: 0, y: 100 },
        ];
    }, [max]);

    function onMove(e: React.MouseEvent): void {
        if (!wrapRef.current) return;
        const r = wrapRef.current.getBoundingClientRect();
        const x = clamp(e.clientX - r.left, 0, r.width);
        const idx = Math.round((x / r.width) * (data.length - 1));
        const i = clamp(idx, 0, data.length - 1);
        const vx = (i / (data.length - 1)) * r.width;
        const dataPoint = data[i];
        if (!dataPoint) return;
        const vy = (1 - dataPoint.v / (max || 1)) * r.height;
        setTip({ x: vx, y: vy, i });
        setHoveredBar(i);
    }

    function onLeave(): void {
        setTip(null);
        setHoveredBar(null);
    }

    const xLabels = useMemo(() => {
        if (data.length < 2) return { l: '', m: '', r: '' };
        const first = data[0];
        const mid = data[Math.floor(data.length / 2)];
        const last = data[data.length - 1];
        return {
            l: first ? dayLabel(first.t) : '',
            m: mid ? dayLabel(mid.t) : '',
            r: last ? dayLabel(last.t) : '',
        };
    }, [data]);

    const w = 100 / (data.length || 1);

    return (
        <div className="chartWrap" ref={wrapRef} onMouseMove={onMove} onMouseLeave={onLeave}>
            <svg className="volsvg" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                    {/* Gradient for high volume bars */}
                    <linearGradient id="volumeGradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0.4" />
                    </linearGradient>
                </defs>

                {/* Grid lines */}
                {[0, 25, 50, 75, 100].map((y) => (
                    <line
                        key={y}
                        x1="0"
                        x2="100"
                        y1={y}
                        y2={y}
                        stroke="var(--grid)"
                        strokeWidth="0.6"
                        opacity="0.7"
                    />
                ))}

                {/* Average line */}
                <line
                    x1="0"
                    x2="100"
                    y1={100 - (avg / (max || 1)) * 100}
                    y2={100 - (avg / (max || 1)) * 100}
                    stroke="currentColor"
                    opacity="0.25"
                    strokeWidth="1"
                    strokeDasharray="4,2"
                />

                {/* Volume bars with gradient */}
                {data.map((d, i) => {
                    const h = (d.v / (max || 1)) * 100;
                    const y = 100 - h;
                    const isAboveAvg = d.v >= avg;
                    const isHovered = hoveredBar === i;

                    return (
                        <rect
                            key={i}
                            x={i * w + 0.15}
                            y={y}
                            width={Math.max(0.2, w - 0.3)}
                            height={h}
                            fill={isAboveAvg ? 'url(#volumeGradient)' : 'currentColor'}
                            opacity={isHovered ? 1 : isAboveAvg ? 0.85 : 0.5}
                            className="volume-bar"
                            style={{
                                transition: 'opacity 0.15s ease',
                            }}
                        />
                    );
                })}

                {/* Crosshair */}
                {tip && (
                    <line
                        x1={(tip.i / (data.length - 1)) * 100}
                        x2={(tip.i / (data.length - 1)) * 100}
                        y1="0"
                        y2="100"
                        stroke="currentColor"
                        opacity="0.3"
                        strokeWidth="1"
                        strokeDasharray="2,2"
                        className="crosshair"
                    />
                )}
            </svg>

            {/* Y-axis labels */}
            <div className="y-axis-labels">
                {yLabels.map((label, i) => (
                    <div key={i} className="y-label" style={{ top: `${label.y}%` }}>
                        {fmtUSDbig(label.value)}
                    </div>
                ))}
            </div>

            {/* Enhanced tooltip */}
            {tip &&
                (() => {
                    const dataPoint = data[tip.i];
                    if (!dataPoint) return null;
                    const ratio = avg > 0 ? dataPoint.v / avg : 1;
                    return (
                        <div className="tooltip enhanced" style={{ left: tip.x, top: tip.y }}>
                            <div className="tooltip-date">{dayLabel(dataPoint.t)}</div>
                            <div className="tooltip-price">{fmtUSDbig(dataPoint.v)}</div>
                            <div className="tooltip-change" style={{ color: 'var(--vol)' }}>
                                {ratio >= 1.5 ? '🔥 ' : ratio <= 0.7 ? '📉 ' : ''}
                                {ratio.toFixed(2)}x ortalama
                            </div>
                        </div>
                    );
                })()}

            <div className="axis">
                <span>{xLabels.l}</span>
                <span>{xLabels.m}</span>
                <span>{xLabels.r}</span>
            </div>
            <div className="axis">
                <span>Ort: {fmtUSDbig(avg)}</span>
                <span>Maks: {fmtUSDbig(max)}</span>
            </div>
        </div>
    );
}
