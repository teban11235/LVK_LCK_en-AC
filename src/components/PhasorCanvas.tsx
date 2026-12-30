import React, { useEffect, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { Complex, angleDeg, fmtPolar, mag } from '../utils/complex';
import { MathText, renderSvgMath } from './MathText';

export interface PhasorVector {
  id: string;
  label: string;
  value: Complex;
  color: string;
  unit: string;
  isResultant?: boolean;
  isPolygonPart?: boolean;
  dashed?: boolean;
  scaleFactor?: number;
}

interface PhasorCanvasProps {
  title: string;
  subtitle?: string;
  vectors: PhasorVector[];
  allowPolygon?: boolean;
  polygonLabel?: string;
  highlightedIds?: string[];
  freqHz?: number;
}

export const PhasorCanvas: React.FC<PhasorCanvasProps> = ({
  title,
  subtitle,
  vectors,
  allowPolygon = true,
  polygonLabel = 'Polígono de suma',
  highlightedIds = [],
  freqHz = 60,
}) => {
  const [viewMode, setViewMode] = useState<'origin' | 'polygon' | 'wave'>('origin');
  const [playing, setPlaying] = useState(false);
  const [phaseShift, setPhaseShift] = useState(0);

  useEffect(() => {
    if (!playing || viewMode !== 'wave') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhaseShift((prev) => (prev + dt * 110) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, viewMode]);

  const effectiveMode = !allowPolygon && viewMode === 'polygon' ? 'origin' : viewMode;

  const svgW = 540;
  const svgH = 290;
  const cx = svgW / 2;
  const cy = svgH / 2;
  const maxRadiusPx = 108;

  const polygonParts = vectors.filter((v) => v.isPolygonPart);
  const scaledVectors = vectors.map((v) => {
    const sf = v.scaleFactor ?? 1;
    return {
      ...v,
      scaled: { re: v.value.re * sf, im: v.value.im * sf },
    };
  });

  let maxExtent = 1e-3;
  scaledVectors.forEach((v) => {
    const m = Math.hypot(v.scaled.re, v.scaled.im);
    if (m > maxExtent) maxExtent = m;
  });

  if (effectiveMode === 'polygon' && polygonParts.length > 0) {
    let accRe = 0;
    let accIm = 0;
    polygonParts.forEach((v) => {
      const sf = v.scaleFactor ?? 1;
      accRe += v.value.re * sf;
      accIm += v.value.im * sf;
      const dist = Math.hypot(accRe, accIm);
      if (dist > maxExtent) maxExtent = dist;
    });
  }

  const pxPerUnit = maxRadiusPx / (maxExtent * 1.14);

  const toScreen = (re: number, im: number) => ({
    x: cx + re * pxPerUnit,
    y: cy - im * pxPerUnit,
  });

  const renderArrow = (
    id: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    label: string,
    isResultant?: boolean,
    dashed?: boolean
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2.5) return null;

    const isHighlighted = highlightedIds.length === 0 || highlightedIds.includes(id);
    const opacity = isHighlighted ? 1 : 0.28;
    const strokeWidth = isResultant ? 3 : isHighlighted && highlightedIds.length > 0 ? 3 : 2.3;

    const angle = Math.atan2(dy, dx);
    const headLen = Math.min(11, len * 0.4);
    const hx1 = x2 - headLen * Math.cos(angle - Math.PI / 6.5);
    const hy1 = y2 - headLen * Math.sin(angle - Math.PI / 6.5);
    const hx2 = x2 - headLen * Math.cos(angle + Math.PI / 6.5);
    const hy2 = y2 - headLen * Math.sin(angle + Math.PI / 6.5);

    const ux = dx / len;
    const uy = dy / len;
    const labelDist = isResultant ? len + 18 : len * 0.62;
    const perpOffset = isResultant ? 0 : uy >= 0 ? -14 : 14;
    const lx = isResultant ? x1 + ux * labelDist : x1 + ux * labelDist - uy * perpOffset;
    const ly = isResultant ? y1 + uy * labelDist : y1 + uy * labelDist + ux * perpOffset;

    const clampedX = Math.max(30, Math.min(svgW - 30, lx));
    const clampedY = Math.max(18, Math.min(svgH - 14, ly));

    return (
      <g key={id} style={{ opacity, transition: 'opacity 180ms ease' }}>
        <line
          x1={x1}
          y1={y1}
          x2={x2 - ux * (headLen * 0.6)}
          y2={y2 - uy * (headLen * 0.6)}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={dashed ? '5 4' : undefined}
          strokeLinecap="round"
        />
        <polygon points={`${x2},${y2} ${hx1},${hy1} ${hx2},${hy2}`} fill={color} />
        <text
          x={clampedX}
          y={clampedY}
          textAnchor="middle"
          dominantBaseline="central"
          className="font-math text-[12px] font-semibold select-none"
          fill={color}
          stroke="var(--svg-halo)"
          strokeWidth={3.8}
          paintOrder="stroke"
        >
          {renderSvgMath(label)}
        </text>
      </g>
    );
  };

  const polygonArrows: React.ReactNode[] = [];
  if (effectiveMode === 'polygon') {
    let accRe = 0;
    let accIm = 0;
    scaledVectors.forEach((v) => {
      if (v.isPolygonPart) {
        const p1 = toScreen(accRe, accIm);
        const nextRe = accRe + v.scaled.re;
        const nextIm = accIm + v.scaled.im;
        const p2 = toScreen(nextRe, nextIm);
        polygonArrows.push(
          renderArrow(v.id, p1.x, p1.y, p2.x, p2.y, v.color, v.label, false, v.dashed)
        );
        accRe = nextRe;
        accIm = nextIm;
      }
    });
    scaledVectors
      .filter((v) => v.isResultant)
      .forEach((v) => {
        const p1 = toScreen(0, 0);
        const p2 = toScreen(v.scaled.re, v.scaled.im);
        polygonArrows.push(
          renderArrow(v.id, p1.x, p1.y, p2.x, p2.y, v.color, v.label, true, true)
        );
      });
  }

  const waveLeft = 40;
  const waveRight = svgW - 18;
  const waveW = waveRight - waveLeft;
  const waveMidY = svgH / 2;
  const waveAmpMax = 94;

  const waveVectors = scaledVectors.filter((v) => mag(v.value) > 1e-4);
  const maxWaveMag = Math.max(
    1e-3,
    ...waveVectors.map((v) => Math.hypot(v.scaled.re, v.scaled.im))
  );

  const buildSinePath = (mScaled: number, angDeg: number) => {
    const steps = 120;
    const ampPx = (mScaled / maxWaveMag) * waveAmpMax;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const tNorm = i / steps;
      const deg = tNorm * 540;
      const rad = ((deg + angDeg - phaseShift) * Math.PI) / 180;
      const x = waveLeft + tNorm * waveW;
      const y = waveMidY - Math.sin(rad) * ampPx;
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
      {/* Header & mode switch */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            <MathText text={title} />
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <MathText text={subtitle} />
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode('origin')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              effectiveMode === 'origin'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Origen común
          </button>
          {allowPolygon && (
            <button
              type="button"
              onClick={() => setViewMode('polygon')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                effectiveMode === 'polygon'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MathText text={polygonLabel} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode('wave')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              effectiveMode === 'wave'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Ondas t
          </button>
        </div>
      </div>

      {/* SVG Stage */}
      <div className="relative bg-whiteboard-grid">
        {effectiveMode !== 'wave' ? (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[250px] sm:h-[280px] 2xl:h-[310px] block"
            role="img"
            aria-label={title}
          >
            {[0.33, 0.66, 1].map((r) => (
              <circle
                key={r}
                cx={cx}
                cy={cy}
                r={maxRadiusPx * r}
                fill="none"
                stroke="var(--svg-grid-ring)"
                strokeWidth={0.9}
                strokeDasharray={r === 1 ? undefined : '3 3'}
              />
            ))}

            <line x1={26} y1={cy} x2={svgW - 26} y2={cy} stroke="var(--svg-axis)" strokeWidth={1.1} />
            <line x1={cx} y1={20} x2={cx} y2={svgH - 20} stroke="var(--svg-axis)" strokeWidth={1.1} />

            <text x={svgW - 22} y={cy - 8} textAnchor="end" className="font-math text-[11px]" fill="var(--svg-muted)">
              +Re (0°)
            </text>
            <text x={30} y={cy - 8} textAnchor="start" className="font-math text-[11px]" fill="var(--svg-muted)">
              −Re (180°)
            </text>
            <text x={cx + 8} y={28} textAnchor="start" className="font-math text-[11px]" fill="var(--svg-muted)">
              +j (+90°)
            </text>
            <text x={cx + 8} y={svgH - 16} textAnchor="start" className="font-math text-[11px]" fill="var(--svg-muted)">
              −j (−90°)
            </text>

            {effectiveMode === 'origin'
              ? scaledVectors.map((v) => {
                  const p2 = toScreen(v.scaled.re, v.scaled.im);
                  return renderArrow(
                    v.id,
                    cx,
                    cy,
                    p2.x,
                    p2.y,
                    v.color,
                    v.label,
                    v.isResultant,
                    v.dashed
                  );
                })
              : polygonArrows}

            <circle cx={cx} cy={cy} r={3.5} fill="var(--svg-node)" />
          </svg>
        ) : (
          <div className="relative">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-[250px] sm:h-[280px] 2xl:h-[310px] block"
              role="img"
              aria-label={`Formas de onda senoidales de ${title}`}
            >
              <line x1={waveLeft} y1={waveMidY} x2={waveRight} y2={waveMidY} stroke="var(--svg-axis)" strokeWidth={1.2} />
              <line x1={waveLeft} y1={26} x2={waveLeft} y2={svgH - 26} stroke="var(--svg-axis)" strokeWidth={1.2} />

              {[0, 90, 180, 270, 360, 450, 540].map((deg) => {
                const x = waveLeft + (deg / 540) * waveW;
                return (
                  <g key={deg}>
                    <line
                      x1={x}
                      y1={30}
                      x2={x}
                      y2={svgH - 30}
                      stroke="var(--svg-grid-line)"
                      strokeWidth={1}
                      strokeDasharray="3 3"
                    />
                    <text
                      x={x}
                      y={svgH - 12}
                      textAnchor="middle"
                      className="font-math text-[10px]"
                      fill="var(--svg-muted)"
                    >
                      {deg}°
                    </text>
                  </g>
                );
              })}

              {waveVectors.map((v) => {
                const mScaled = Math.hypot(v.scaled.re, v.scaled.im);
                const ang = angleDeg(v.value);
                const isHighlighted = highlightedIds.length === 0 || highlightedIds.includes(v.id);
                return (
                  <path
                    key={v.id}
                    d={buildSinePath(mScaled, ang)}
                    fill="none"
                    stroke={v.color}
                    strokeWidth={v.isResultant ? 2.8 : 2}
                    strokeDasharray={v.dashed ? '6 4' : undefined}
                    opacity={isHighlighted ? 1 : 0.25}
                  />
                );
              })}

              <text x={waveLeft + 6} y={24} className="font-math text-[11px]" fill="var(--svg-muted)">
                f = {freqHz} Hz · ω = {(2 * Math.PI * freqHz).toFixed(0)} rad/s
              </text>
            </svg>

            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pausar onda' : 'Animar onda'}
            </button>
          </div>
        )}
      </div>

      {/* Clean tabular legend below canvas */}
      <div className="px-4 py-2 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
        {vectors.map((v) => (
          <div key={v.id} className="flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-0.5 shrink-0"
              style={{ backgroundColor: v.color }}
              aria-hidden="true"
            />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              <MathText text={v.label} />:
            </span>
            <span className="font-math text-slate-600 dark:text-slate-300">
              {fmtPolar(v.value, 2, v.unit)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
