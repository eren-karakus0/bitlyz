'use client';

import { useMemo, useRef, useState, useEffect } from 'react';
import { dayLabel } from '../lib/format';
import { useChartZoom } from '../hooks/useChartZoom';
import { generateOHLC, getCandleColor, formatOHLC, type OHLCPoint } from '../lib/chartUtils';
import ChartControls from './ChartControls';
import { calculateSMA, calculateRSI } from '../lib/indicators';
import type { PricePoint } from '../types';

interface Tip {
    x: number;
    y: number;
    i: number;
}

function clamp(n: number, a: number, b: number): number {
    return Math.max(a, Math.min(b, n));
}

interface CandlestickChartProps {
    data: PricePoint[];
    style?: 'candle' | 'area';
}

export default function CandlestickChart({ data, style = 'candle' }: CandlestickChartProps): React.JSX.Element {
    const [tip, setTip] = useState<Tip | null>(null);
    const [showSMA, setShowSMA] = useState(false);
    const [showRSI, setShowRSI] = useState(false);
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const svgRef = useRef<SVGSVGElement | null>(null);

    const { zoom, visibleRange, handleWheel, zoomIn, zoomOut, reset } = useChartZoom(data.length);

    // Generate OHLC data
    const ohlcData = useMemo(() => generateOHLC(data), [data]);

    // Visible data based on zoom
    const visibleData = useMemo(() => {
        return ohlcData.slice(visibleRange.start, visibleRange.end);
    }, [ohlcData, visibleRange]);

    const smaData = useMemo(() => {
        const prices = ohlcData.map(d => d.c);
        const sma = calculateSMA(prices, 20);
        return sma.slice(visibleRange.start, visibleRange.end);
    }, [ohlcData, visibleRange]);

    const rsiData = useMemo(() => {
        const prices = ohlcData.map(d => d.c);
        const rsi = calculateRSI(prices, 14);
        return rsi.slice(visibleRange.start, visibleRange.end);
    }, [ohlcData, visibleRange]);

    // Calculate min/max for scaling
    const { min, max } = useMemo(() => {
        const highs = visibleData.map((d) => d.h);
        const lows = visibleData.map((d) => d.l);
        return {
            min: Math.min(...lows),
            max: Math.max(...highs),
        };
    }, [visibleData]);

    // Y-axis labels
    const yLabels = useMemo(() => {
        const range = max - min;
        const step = range / 4;
        return [
            { value: max, y: 0 },
            { value: max - step, y: 25 },
            { value: max - step * 2, y: 50 },
            { value: max - step * 3, y: 75 },
            { value: min, y: 100 },
        ];
    }, [min, max]);

    // Mouse wheel zoom
    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;

        svg.addEventListener('wheel', handleWheel, { passive: false });
        return () => svg.removeEventListener('wheel', handleWheel);
    }, [handleWheel]);

    function onMove(e: React.MouseEvent): void {
        if (!wrapRef.current) return;
        const r = wrapRef.current.getBoundingClientRect();
        const x = clamp(e.clientX - r.left, 0, r.width);
        const idx = Math.round((x / r.width) * (visibleData.length - 1));
        const i = clamp(idx, 0, visibleData.length - 1);
        const vx = (i / (visibleData.length - 1)) * r.width;
        const dataPoint = visibleData[i];
        if (!dataPoint) return;
        const vy = (1 - (dataPoint.c - min) / (max - min || 1)) * r.height;
        setTip({ x: vx, y: vy, i });
    }

    function onLeave(): void {
        setTip(null);
    }

    const xLabels = useMemo(() => {
        if (visibleData.length < 2) return { l: '', m: '', r: '' };
        const first = visibleData[0];
        const mid = visibleData[Math.floor(visibleData.length / 2)];
        const last = visibleData[visibleData.length - 1];
        return {
            l: first ? dayLabel(first.t) : '',
            m: mid ? dayLabel(mid.t) : '',
            r: last ? dayLabel(last.t) : '',
        };
    }, [visibleData]);

    const candleWidth = useMemo(() => {
        const count = visibleData.length || 1;
        // Profesyonel grafiklerde mum genişliği ~%70, boşluk ~%30
        const totalWidthPerCandle = 100 / count;
        const bodyRatio = 0.7; // Mumun kendisi için %70
        const width = totalWidthPerCandle * bodyRatio;
        // Minimum 0.8 (çok sık veri) maksimum 4 (az veri)
        return Math.max(0.8, Math.min(width, 4));
    }, [visibleData.length]);

    return (
        <div className="chartWrap" ref={wrapRef} onMouseMove={onMove} onMouseLeave={onLeave}>
            <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6, zIndex: 10 }}>
                <button
                    className={`badge ${showSMA ? 'active' : ''}`}
                    onClick={() => setShowSMA(!showSMA)}
                    style={{ cursor: 'pointer', background: showSMA ? 'var(--accent)' : 'var(--bg)', borderColor: showSMA ? 'var(--accent)' : 'var(--border)' }}
                >
                    SMA (20)
                </button>
                <button
                    className={`badge ${showRSI ? 'active' : ''}`}
                    onClick={() => setShowRSI(!showRSI)}
                    style={{ cursor: 'pointer', background: showRSI ? 'var(--accent)' : 'var(--bg)', borderColor: showRSI ? 'var(--accent)' : 'var(--border)' }}
                >
                    RSI (14)
                </button>
            </div>
            <ChartControls onZoomIn={zoomIn} onZoomOut={zoomOut} onReset={reset} zoom={zoom} />

            <svg
                ref={svgRef}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="candlestick-chart"
                style={{ overflow: 'visible' }}
            >
                <defs>
                    <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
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
                {[0, 25, 50, 75, 100].map((x) => (
                    <line
                        key={x}
                        y1="0"
                        y2="100"
                        x1={x}
                        x2={x}
                        stroke="var(--grid)"
                        strokeWidth="0.6"
                        opacity="0.35"
                    />
                ))}

                {/* Content */}
                {style === 'candle' ? (
                    visibleData.map((candle, i) => {
                        const denominator = visibleData.length - 1 || 1;
                        const x = (i / denominator) * 100;
                        const range = max - min || 1;

                        const yHigh = 100 - ((candle.h - min) / range) * 100;
                        const yLow = 100 - ((candle.l - min) / range) * 100;
                        const yOpen = 100 - ((candle.o - min) / range) * 100;
                        const yClose = 100 - ((candle.c - min) / range) * 100;

                        const bodyTop = Math.min(yOpen, yClose);
                        const bodyHeight = Math.abs(yClose - yOpen);

                        const candleType = getCandleColor(candle.o, candle.c);
                        const color =
                            candleType === 'bullish'
                                ? 'var(--up)'
                                : candleType === 'bearish'
                                    ? 'var(--down)'
                                    : 'var(--muted)';

                        const isHovered = tip?.i === i;

                        // Fitil (wick) kalınlığı - mum genişliğine orantılı
                        const wickWidth = Math.max(0.3, candleWidth * 0.12);

                        return (
                            <g key={i} className="candle" opacity={isHovered ? 1 : 0.95}>
                                {/* Üst fitil - High to body top */}
                                <line
                                    x1={x}
                                    y1={yHigh}
                                    x2={x}
                                    y2={bodyTop}
                                    stroke={color}
                                    strokeWidth={wickWidth}
                                />
                                {/* Alt fitil - Body bottom to Low */}
                                <line
                                    x1={x}
                                    y1={bodyTop + Math.max(bodyHeight, 0.4)}
                                    x2={x}
                                    y2={yLow}
                                    stroke={color}
                                    strokeWidth={wickWidth}
                                />
                                {/* Mum gövdesi - Her iki tip de dolu */}
                                <rect
                                    x={x - candleWidth / 2}
                                    y={bodyTop}
                                    width={candleWidth}
                                    height={Math.max(bodyHeight, 0.4)}
                                    fill={color}
                                    stroke={color}
                                    strokeWidth="0.15"
                                    className="candle-body"
                                    rx="0.1"
                                />
                            </g>
                        );
                    })
                ) : (
                    (() => {
                        const points = visibleData.map((d, i) => ({
                            x: (i / (visibleData.length - 1 || 1)) * 100,
                            y: 100 - ((d.c - min) / (max - min || 1)) * 100
                        }));

                        if (points.length === 0) return null;

                        let pathD = `M ${points[0]!.x} ${points[0]!.y}`;
                        for (let i = 0; i < points.length - 1; i++) {
                            const p0 = points[i];
                            const p1 = points[i + 1];
                            if (!p0 || !p1) continue;
                            const cp1x = p0.x + (p1.x - p0.x) / 2;
                            pathD += ` C ${cp1x} ${p0.y}, ${cp1x} ${p1.y}, ${p1.x} ${p1.y}`;
                        }

                        const areaPath = `${pathD} L 100 100 L 0 100 Z`;

                        return (
                            <g key="area-chart">
                                <path d={areaPath} fill="url(#areaGrad)" stroke="none" pointerEvents="none" />
                                <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" pointerEvents="none" />
                            </g>
                        );
                    })()
                )}

                {/* SMA Line */}
                {showSMA && (() => {
                    const points = smaData.map((val, i) => {
                        if (val === null) return null;
                        const x = (i / (visibleData.length - 1 || 1)) * 100;
                        const y = 100 - ((val - min) / (max - min || 1)) * 100;
                        return `${x},${y}`;
                    }).filter(Boolean).join(' ');

                    return (
                        <polyline
                            points={points}
                            fill="none"
                            stroke="var(--mid)"
                            strokeWidth="1.2"
                            opacity="0.8"
                            style={{ transition: 'all 0.3s' }}
                        />
                    );
                })()}

                {/* Crosshair */}
                {tip && (() => {
                    const dataPoint = visibleData[tip.i];
                    if (!dataPoint) return null;
                    const yClose = 100 - ((dataPoint.c - min) / (max - min || 1)) * 100;
                    const candleType = getCandleColor(dataPoint.o, dataPoint.c);
                    const color =
                        candleType === 'bullish'
                            ? 'var(--up)'
                            : candleType === 'bearish'
                                ? 'var(--down)'
                                : 'var(--muted)';

                    return (
                        <g key="crosshair">
                            {/* Vertical crosshair */}
                            <line
                                x1={(tip.i / (visibleData.length - 1 || 1)) * 100}
                                x2={(tip.i / (visibleData.length - 1 || 1)) * 100}
                                y1="0"
                                y2="100"
                                stroke={color}
                                opacity="0.3"
                                strokeWidth="0.5"
                                strokeDasharray="2,2"
                                className="crosshair"
                            />
                            {/* Horizontal crosshair */}
                            <line
                                x1="0"
                                x2="100"
                                y1={yClose}
                                y2={yClose}
                                stroke={color}
                                opacity="0.3"
                                strokeWidth="0.5"
                                strokeDasharray="2,2"
                                className="crosshair"
                            />
                        </g>
                    );
                })()}
            </svg>

            {/* RSI Panel */}
            {showRSI && (
                <div style={{ height: 60, marginTop: 10, position: 'relative', borderTop: '1px solid var(--border)' }}>
                    <div className="muted" style={{ position: 'absolute', top: 2, left: 0, fontSize: 10 }}>RSI (14)</div>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ height: '100%', width: '100%' }}>
                        <line x1="0" x2="100" y1="30" y2="30" stroke="var(--down)" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.3" />
                        <line x1="0" x2="100" y1="70" y2="70" stroke="var(--good)" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.3" />
                        {(() => {
                            const points = rsiData.map((val, i) => {
                                if (val === null) return null;
                                const x = (i / (visibleData.length - 1 || 1)) * 100;
                                const y = 100 - val; // RSI is 0-100
                                return `${x},${y}`;
                            }).filter(Boolean).join(' ');

                            return (
                                <polyline
                                    points={points}
                                    fill="none"
                                    stroke="var(--accent)"
                                    strokeWidth="1.5"
                                />
                            );
                        })()}
                    </svg>
                </div>
            )}

            {/* Y-axis labels */}
            <div className="y-axis-labels">
                {yLabels.map((label, i) => (
                    <div key={i} className="y-label" style={{ top: `${label.y}%` }}>
                        ${label.value.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </div>
                ))}
            </div>

            {/* Enhanced OHLC tooltip */}
            {
                tip && (() => {
                    const dataPoint = visibleData[tip.i];
                    if (!dataPoint) return null;
                    const ohlc = formatOHLC(dataPoint);
                    const candleType = getCandleColor(dataPoint.o, dataPoint.c);
                    const color =
                        candleType === 'bullish'
                            ? 'var(--up)'
                            : candleType === 'bearish'
                                ? 'var(--down)'
                                : 'var(--muted)';

                    return (
                        <div className="tooltip ohlc-tooltip" style={{ left: tip.x, top: tip.y }}>
                            <div className="tooltip-date">{dayLabel(dataPoint.t)}</div>
                            <div className="ohlc-grid">
                                <div className="ohlc-row">
                                    <span className="ohlc-label">O:</span>
                                    <span className="ohlc-value">{ohlc.open}</span>
                                </div>
                                <div className="ohlc-row">
                                    <span className="ohlc-label">H:</span>
                                    <span className="ohlc-value" style={{ color: 'var(--good)' }}>
                                        {ohlc.high}
                                    </span>
                                </div>
                                <div className="ohlc-row">
                                    <span className="ohlc-label">L:</span>
                                    <span className="ohlc-value" style={{ color: 'var(--bad)' }}>
                                        {ohlc.low}
                                    </span>
                                </div>
                                <div className="ohlc-row">
                                    <span className="ohlc-label">C:</span>
                                    <span className="ohlc-value" style={{ color, fontWeight: 900 }}>
                                        {ohlc.close}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })()
            }

            <div className="axis">
                <span>{xLabels.l}</span>
                <span>{xLabels.m}</span>
                <span>{xLabels.r}</span>
            </div>
            <div className="axis">
                <span>Min: ${min.toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>
                <span>Maks: ${max.toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>
            </div>
        </div >
    );
}
