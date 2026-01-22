'use client';

import { useMemo, useRef, useState, useEffect } from 'react';
import { dayLabel, fmtUSD, fmtPct } from '../lib/format';
import { useChartZoom } from '../hooks/useChartZoom';
import ChartControls from './ChartControls';
import type { PricePoint } from '../types';

interface Tip {
  x: number;
  y: number;
  i: number;
}

function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

function toneForMove(prev: number, cur: number): 'up' | 'down' | 'flat' {
  if (cur > prev) return 'up';
  if (cur < prev) return 'down';
  return 'flat';
}

interface SvgLineChartProps {
  data: PricePoint[];
}

export default function SvgLineChart({ data }: SvgLineChartProps): React.JSX.Element {
  const [tip, setTip] = useState<Tip | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const { zoom, visibleRange, handleWheel, zoomIn, zoomOut, reset } = useChartZoom(data.length);

  // Visible data based on zoom
  const visibleData = useMemo(() => {
    return data.slice(visibleRange.start, visibleRange.end);
  }, [data, visibleRange]);

  const vals = useMemo(() => visibleData.map((d) => d.v), [visibleData]);
  const min = useMemo(() => Math.min(...vals), [vals]);
  const max = useMemo(() => Math.max(...vals), [vals]);

  const xy = useMemo(() => {
    if (!visibleData || visibleData.length < 2)
      return [] as Array<{ x: number; y: number; v: number; t: number }>;
    return visibleData.map((d, i) => {
      const x = (i / (visibleData.length - 1)) * 100;
      const y = 100 - ((d.v - min) / (max - min || 1)) * 100;
      return { x, y, v: d.v, t: d.t };
    });
  }, [visibleData, min, max]);

  const segments = useMemo(() => {
    if (xy.length < 2)
      return [] as Array<{
        a: typeof xy[number];
        b: typeof xy[number];
        tone: 'up' | 'down' | 'flat';
      }>;
    const out: Array<{
      a: typeof xy[number];
      b: typeof xy[number];
      tone: 'up' | 'down' | 'flat';
    }> = [];
    for (let i = 1; i < xy.length; i++) {
      const a = xy[i - 1];
      const b = xy[i];
      if (a && b) {
        out.push({ a, b, tone: toneForMove(a.v, b.v) });
      }
    }
    return out;
  }, [xy]);

  // Area path for gradient fill
  const areaPath = useMemo(() => {
    if (xy.length < 2) return '';
    const points = xy.map((p) => `${p.x},${p.y}`).join(' L ');
    return `M ${points} L ${xy[xy.length - 1]?.x},100 L ${xy[0]?.x},100 Z`;
  }, [xy]);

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
    const vy = (1 - (dataPoint.v - min) / (max - min || 1)) * r.height;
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

  const tipMove = useMemo(() => {
    if (!tip || tip.i <= 0) return null;
    const prev = visibleData[tip.i - 1];
    const cur = visibleData[tip.i];
    if (!prev || !cur) return null;
    const pct = prev.v ? ((cur.v / prev.v) - 1) * 100 : 0;
    return { pct, tone: toneForMove(prev.v, cur.v) };
  }, [tip, visibleData]);

  const tipTone =
    tipMove?.tone === 'down' ? 'var(--down)' : tipMove?.tone === 'up' ? 'var(--up)' : 'var(--line)';

  return (
    <div className="chartWrap" ref={wrapRef} onMouseMove={onMove} onMouseLeave={onLeave}>
      <ChartControls onZoomIn={zoomIn} onZoomOut={zoomOut} onReset={reset} zoom={zoom} />

      <svg
        ref={svgRef}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="price-chart"
      >
        <defs>
          {/* Gradient for area fill */}
          <linearGradient id="priceGradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--line)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--line)" stopOpacity="0.05" />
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

        {/* Area fill with gradient */}
        {areaPath && <path d={areaPath} fill="url(#priceGradient)" />}

        {/* Directional segments: green up / red down */}
        {segments.map((s, idx) => {
          const color =
            s.tone === 'down' ? 'var(--down)' : s.tone === 'up' ? 'var(--up)' : 'var(--line)';
          return (
            <line
              key={idx}
              x1={s.a.x}
              y1={s.a.y}
              x2={s.b.x}
              y2={s.b.y}
              stroke={color}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.95}
              className="price-line"
            />
          );
        })}

        {/* Crosshair and hover indicator */}
        {tip &&
          (() => {
            const dataPoint = visibleData[tip.i];
            if (!dataPoint) return null;
            return (
              <>
                {/* Vertical crosshair */}
                <line
                  x1={(tip.i / (visibleData.length - 1)) * 100}
                  x2={(tip.i / (visibleData.length - 1)) * 100}
                  y1="0"
                  y2="100"
                  stroke={tipTone}
                  opacity="0.3"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                  className="crosshair"
                />
                {/* Horizontal crosshair */}
                <line
                  x1="0"
                  x2="100"
                  y1={100 - ((dataPoint.v - min) / (max - min || 1)) * 100}
                  y2={100 - ((dataPoint.v - min) / (max - min || 1)) * 100}
                  stroke={tipTone}
                  opacity="0.3"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                  className="crosshair"
                />
                {/* Hover point */}
                <circle
                  cx={(tip.i / (visibleData.length - 1)) * 100}
                  cy={100 - ((dataPoint.v - min) / (max - min || 1)) * 100}
                  r="2.5"
                  fill={tipTone}
                  className="hover-point"
                />
              </>
            );
          })()}
      </svg>

      {/* Y-axis labels */}
      <div className="y-axis-labels">
        {yLabels.map((label, i) => (
          <div key={i} className="y-label" style={{ top: `${label.y}%` }}>
            {fmtUSD(label.value, 2)}
          </div>
        ))}
      </div>

      {/* Enhanced tooltip */}
      {tip &&
        (() => {
          const dataPoint = visibleData[tip.i];
          if (!dataPoint) return null;
          return (
            <div className="tooltip enhanced" style={{ left: tip.x, top: tip.y }}>
              <div className="tooltip-date">{dayLabel(dataPoint.t)}</div>
              <div className="tooltip-price">{fmtUSD(dataPoint.v, 2)}</div>
              {tipMove && (
                <div className="tooltip-change" style={{ color: tipTone }}>
                  {tipMove.pct >= 0 ? '▲' : '▼'} {fmtPct(tipMove.pct)}
                </div>
              )}
            </div>
          );
        })()}

      <div className="axis">
        <span>{xLabels.l}</span>
        <span>{xLabels.m}</span>
        <span>{xLabels.r}</span>
      </div>
      <div className="axis">
        <span>Min: {fmtUSD(min, 2)}</span>
        <span>Maks: {fmtUSD(max, 2)}</span>
      </div>
    </div>
  );
}
