import React, { useMemo, useState } from 'react';
import {
  fmtAdmittanceUnit,
  fmtNum,
  fmtPolar,
  fmtRect,
  mag,
  solveParallelRlc,
} from '../utils/complex';
import { PhasorCanvas, PhasorVector } from '../components/PhasorCanvas';
import { StepDeck, TeachingStep } from '../components/StepDeck';
import { ParamSlider } from '../components/ParamSlider';
import { MathText, renderSvgMath } from '../components/MathText';

export const LckParallelModule: React.FC = () => {
  const [sourceType, setSourceType] = useState<'voltage' | 'current'>('voltage');
  const [sourceMag, setSourceMag] = useState(120);
  const [sourceAngle, setSourceAngle] = useState(0);
  const [freqHz, setFreqHz] = useState(60);
  const [rOhm, setROhm] = useState(40);
  const [lMilliH, setLMilliH] = useState(120);
  const [cMicroF, setCMicroF] = useState(50);
  const [currentStep, setCurrentStep] = useState(0);

  const handleSourceSwitch = (nextType: 'voltage' | 'current') => {
    setSourceType(nextType);
    if (nextType === 'voltage') {
      setSourceMag(120);
      setSourceAngle(0);
    } else {
      setSourceMag(5);
      setSourceAngle(0);
    }
    setCurrentStep(0);
  };

  const sol = useMemo(
    () =>
      solveParallelRlc({
        sourceType,
        sourceMag,
        sourceAngle,
        freqHz,
        rOhm,
        lMilliH,
        cMicroF,
      }),
    [sourceType, sourceMag, sourceAngle, freqHz, rOhm, lMilliH, cMicroF]
  );

  const yRFmt = fmtAdmittanceUnit(sol.YR);
  const yLFmt = fmtAdmittanceUnit(sol.YL);
  const yCFmt = fmtAdmittanceUnit(sol.YC);
  const yTFmt = fmtAdmittanceUnit(sol.YT);

  const steps: TeachingStep[] = useMemo(
    () => [
      {
        title: 'Identificar el nodo principal y convención de signos',
        formula: 'ΣI_{entrantes} = ΣI_{salientes}  ⇒  I_T = I_R + I_L + I_C',
        result:
          sourceType === 'voltage'
            ? `Voltaje común E = ${fmtPolar(sol.E, 1, 'V')} en todas las ramas`
            : `Fuente de corriente I_T = ${fmtPolar(sol.IT, 2, 'A')} entrando al nodo superior`,
        note: 'En paralelo la tensión E es idéntica sobre cada rama, mientras que las corrientes de rama se combinan fasorialmente.',
        highlightIds: ['IT', 'E'],
      },
      {
        title: 'Transformar cada rama en su admitancia compleja',
        formula: 'Y_R = 1/R = G,   Y_L = −j/X_L,   Y_C = +j/X_C',
        result: `Y_R = ${yRFmt.rect} · Y_L = ${yLFmt.rect} · Y_C = ${yCFmt.rect}`,
        note: 'Observa el cambio de signo respecto a impedancias: el inductor aporta susceptancia negativa (−jB_L) y el capacitor positiva (+jB_C).',
        highlightIds: ['IR', 'IL', 'IC'],
      },
      {
        title: 'Calcular la admitancia total por suma directa',
        formula: 'Y_T = Y_R + Y_L + Y_C = G + j(B_C − B_L)',
        result: `Y_T = ${yTFmt.rect} = ${yTFmt.polar}`,
        note: 'Usar admitancias generaliza la suma de conductancias en DC y evita fracciones inversas complejas.',
        highlightIds: ['IT'],
      },
      {
        title:
          sourceType === 'voltage'
            ? 'Determinar la corriente total de la fuente'
            : 'Determinar el voltaje nodal común E',
        formula: sourceType === 'voltage' ? 'I_T = E · Y_T' : 'E = I_T / Y_T',
        result:
          sourceType === 'voltage'
            ? `I_T = ${fmtPolar(sol.IT, 2, 'A')} = ${fmtRect(sol.IT, 2, 'A')}`
            : `E = ${fmtPolar(sol.E, 2, 'V')} = ${fmtRect(sol.E, 2, 'V')}`,
        note:
          sourceType === 'voltage'
            ? 'También equivale a dividir E entre la impedancia total equivalente Z_T = 1/Y_T.'
            : 'Al conocer E, el voltaje en las tres ramas queda completamente determinado por LVK.',
        highlightIds: ['IT', 'E'],
      },
      {
        title: 'Calcular las corrientes fasoriales en cada rama',
        formula: 'I_k = E · Y_k = E / Z_k',
        result: `I_R = ${fmtPolar(sol.IR, 2, 'A')} · I_L = ${fmtPolar(sol.IL, 2, 'A')} · I_C = ${fmtPolar(sol.IC, 2, 'A')}`,
        note: 'I_L atrasa 90° respecto a E, mientras que I_C adelanta 90° respecto a E; por eso se cancelan parcialmente.',
        highlightIds: ['IR', 'IL', 'IC'],
      },
      {
        title: 'Verificar LCK y evaluar susceptancia neta / potencia',
        formula: 'I_T = I_R + I_L + I_C   ·   B_{neta} = B_C − B_L',
        result: `ΣI_k = ${fmtRect(sol.ISum, 2, 'A')} = ${fmtPolar(sol.ISum, 2, 'A')} · P = ${fmtNum(sol.avgPowerW, 1)} W`,
        note: `Susceptancia neta B = ${fmtNum(sol.netSusceptance * 1000, 2)} mS ⇒ FP = ${fmtNum(sol.pf, 3)} (${sol.pfType}).`,
        highlightIds: ['IT', 'IR', 'IL', 'IC'],
      },
    ],
    [sourceType, sol, yRFmt, yLFmt, yCFmt, yTFmt]
  );

  const activeHighlights = steps[currentStep]?.highlightIds ?? [];
  const isHighlighted = (id: string) =>
    activeHighlights.length === 0 || activeHighlights.includes(id);

  const iMax = Math.max(mag(sol.IT), mag(sol.IR), mag(sol.IL), mag(sol.IC), 0.1);
  const eScale = (iMax * 0.65) / Math.max(mag(sol.E), 0.1);

  const phasorVectors: PhasorVector[] = [
    { id: 'IR', label: 'I_R', value: sol.IR, color: 'var(--svg-green)', unit: 'A', isPolygonPart: true },
    { id: 'IL', label: 'I_L', value: sol.IL, color: 'var(--svg-orange)', unit: 'A', isPolygonPart: true },
    { id: 'IC', label: 'I_C', value: sol.IC, color: 'var(--svg-cyan)', unit: 'A', isPolygonPart: true },
    { id: 'IT', label: 'I_T', value: sol.IT, color: 'var(--svg-rose)', unit: 'A', isResultant: true },
    {
      id: 'E',
      label: 'E (esc.)',
      value: sol.E,
      color: 'var(--svg-blue)',
      unit: 'V',
      dashed: true,
      scaleFactor: eScale,
    },
  ];

  const scalarDiff = Math.abs(sol.scalarCurrentSum - mag(sol.IT));

  return (
    <div className="space-y-4 flex-1 flex flex-col">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            LCK en Circuitos AC en Paralelo y Admitancias
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            En un nodo en paralelo las ramas comparten el mismo voltaje{' '}
            <span className="font-math font-semibold text-slate-800 dark:text-slate-200">E</span>, y las corrientes se combinan fasorialmente usando admitancias:{' '}
            <MathText text="I_T = E·Y_T = ΣI_k" className="font-math font-semibold text-slate-800 dark:text-slate-200" />.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start lg:self-auto">
          <button
            type="button"
            onClick={() => handleSourceSwitch('voltage')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              sourceType === 'voltage'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Fuente de Voltaje (E)
          </button>
          <button
            type="button"
            onClick={() => handleSourceSwitch('current')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              sourceType === 'current'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MathText text="Fuente de Corriente (I_T)" />
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch flex-1">
        {/* LEFT STAGE */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Red paralela RLC con nodo principal
              </h2>
              <div className="flex items-center gap-3 text-xs font-math text-slate-600 dark:text-slate-300">
                <span>E = {fmtPolar(sol.E, 1, 'V')}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>
                  <MathText text={`Y_T = ${yTFmt.polar}`} />
                </span>
              </div>
            </div>

            <div className="bg-whiteboard-grid p-2.5">
              <svg
                viewBox="0 0 760 305"
                className="w-full h-auto max-h-[305px] 2xl:max-h-[345px] block"
                role="img"
                aria-label="Circuito RLC en paralelo con admitancias y corrientes de rama"
              >
                {/* Top & bottom rails */}
                <line x1="138" y1="74" x2="650" y2="74" stroke="var(--svg-wire)" strokeWidth={2.3} />
                <line x1="138" y1="252" x2="650" y2="252" stroke="var(--svg-wire)" strokeWidth={2.3} />
                {/* Source vertical leads */}
                <line x1="138" y1="74" x2="138" y2="134" stroke="var(--svg-wire)" strokeWidth={2.2} />
                <line x1="138" y1="190" x2="138" y2="252" stroke="var(--svg-wire)" strokeWidth={2.2} />

                {/* Branch vertical wires */}
                {[310, 480, 650].map((x) => (
                  <g key={x}>
                    <line x1={x} y1="74" x2={x} y2="120" stroke="var(--svg-wire)" strokeWidth={2.1} />
                    <line x1={x} y1="208" x2={x} y2="252" stroke="var(--svg-wire)" strokeWidth={2.1} />
                    <circle cx={x} cy="74" r={4.5} fill="var(--svg-node)" />
                    <circle cx={x} cy="252" r={3.5} fill="var(--svg-wire)" />
                  </g>
                ))}

                {/* Main node callout placed cleanly above the right half of top rail (zero collision with IT) */}
                <text x="515" y="42" textAnchor="middle" className="font-math text-[11.5px] font-bold" fill="var(--svg-text)">
                  Nodo principal (E = {fmtPolar(sol.E, 1, 'V')})
                </text>

                {/* Total current IT entering node on left segment */}
                <g opacity={isHighlighted('IT') ? 1 : 0.45}>
                  <line x1="162" y1="58" x2="232" y2="58" stroke="var(--svg-rose)" strokeWidth={2.4} />
                  <polygon points="240,58 228,53 228,63" fill="var(--svg-rose)" />
                  <text x="200" y="42" textAnchor="middle" className="font-math text-[12px] font-bold" fill="var(--svg-rose)">
                    {renderSvgMath(`I_T = ${fmtPolar(sol.IT, 2, 'A')}`)}
                  </text>
                </g>

                {/* Source symbol with value neatly on the LEFT */}
                <g opacity={isHighlighted('E') || isHighlighted('IT') ? 1 : 0.5}>
                  <circle
                    cx="138"
                    cy="162"
                    r="28"
                    fill={sourceType === 'voltage' ? 'var(--svg-blue-bg)' : 'var(--svg-rose-bg)'}
                    stroke={sourceType === 'voltage' ? 'var(--svg-blue)' : 'var(--svg-rose)'}
                    strokeWidth={2.4}
                  />
                  {sourceType === 'voltage' ? (
                    <>
                      <path
                        d="M 123 162 Q 130.5 148, 138 162 T 153 162"
                        fill="none"
                        stroke="var(--svg-blue)"
                        strokeWidth={2.2}
                      />
                      <text x="102" y="136" className="font-math text-[14px] font-bold" fill="var(--svg-blue)">+</text>
                      <text x="103" y="198" className="font-math text-[14px] font-bold" fill="var(--svg-blue)">−</text>
                      <text x="94" y="158" textAnchor="end" className="font-math text-[13px] font-bold" fill="var(--svg-blue)">E</text>
                    </>
                  ) : (
                    <>
                      <line x1="138" y1="179" x2="138" y2="149" stroke="var(--svg-rose)" strokeWidth={2.4} />
                      <polygon points="138,142 132,154 144,154" fill="var(--svg-rose)" />
                      <text x="94" y="158" textAnchor="end" className="font-math text-[13px] font-bold" fill="var(--svg-rose)">
                        {renderSvgMath('I_T')}
                      </text>
                    </>
                  )}
                  <text x="94" y="176" textAnchor="end" className="font-math text-[11px] font-medium" fill="var(--svg-text)">
                    {sourceType === 'voltage' ? fmtPolar(sol.E, 0, 'V') : fmtPolar(sol.IT, 1, 'A')}
                  </text>
                </g>

                {/* Ground */}
                <g stroke="var(--svg-wire)" strokeWidth={2}>
                  <line x1="138" y1="252" x2="138" y2="270" />
                  <line x1="123" y1="270" x2="153" y2="270" />
                  <line x1="128" y1="276" x2="148" y2="276" />
                  <line x1="133" y1="282" x2="143" y2="282" />
                </g>

                {/* Branch 1: R / YR */}
                <g opacity={isHighlighted('IR') ? 1 : 0.55}>
                  <line x1="296" y1="86" x2="296" y2="108" stroke="var(--svg-green)" strokeWidth={2} />
                  <polygon points="296,114 292,105 300,105" fill="var(--svg-green)" />
                  <text x="286" y="103" textAnchor="end" className="font-math text-[11.5px] font-bold" fill="var(--svg-green)">
                    {renderSvgMath('I_R')}
                  </text>
                  <rect x="256" y="120" width="108" height="88" rx="7" fill="var(--svg-green-bg)" stroke="var(--svg-green)" strokeWidth={2.2} />
                  <text x="310" y="148" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-green)">
                    {renderSvgMath('Y_R')}
                  </text>
                  <text x="310" y="168" textAnchor="middle" className="font-math text-[10.5px]" fill="var(--svg-green-sub)">
                    R = {rOhm} Ω
                  </text>
                  <text x="310" y="188" textAnchor="middle" className="font-math text-[10.5px] font-semibold" fill="var(--svg-green)">
                    {fmtPolar(sol.IR, 2, 'A')}
                  </text>
                </g>

                {/* Branch 2: L / YL */}
                <g opacity={isHighlighted('IL') ? 1 : 0.55}>
                  <line x1="466" y1="86" x2="466" y2="108" stroke="var(--svg-orange)" strokeWidth={2} />
                  <polygon points="466,114 462,105 470,105" fill="var(--svg-orange)" />
                  <text x="456" y="103" textAnchor="end" className="font-math text-[11.5px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath('I_L')}
                  </text>
                  <rect x="426" y="120" width="108" height="88" rx="7" fill="var(--svg-orange-bg)" stroke="var(--svg-orange)" strokeWidth={2.2} />
                  <text x="480" y="148" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath('Y_L')}
                  </text>
                  <text x="480" y="168" textAnchor="middle" className="font-math text-[10.5px]" fill="var(--svg-orange-sub)">
                    {renderSvgMath(`X_L = ${fmtNum(sol.ZL.im, 1)} Ω`)}
                  </text>
                  <text x="480" y="188" textAnchor="middle" className="font-math text-[10.5px] font-semibold" fill="var(--svg-orange)">
                    {fmtPolar(sol.IL, 2, 'A')}
                  </text>
                </g>

                {/* Branch 3: C / YC */}
                <g opacity={isHighlighted('IC') ? 1 : 0.55}>
                  <line x1="636" y1="86" x2="636" y2="108" stroke="var(--svg-cyan)" strokeWidth={2} />
                  <polygon points="636,114 632,105 640,105" fill="var(--svg-cyan)" />
                  <text x="626" y="103" textAnchor="end" className="font-math text-[11.5px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath('I_C')}
                  </text>
                  <rect x="596" y="120" width="108" height="88" rx="7" fill="var(--svg-cyan-bg)" stroke="var(--svg-cyan)" strokeWidth={2.2} />
                  <text x="650" y="148" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath('Y_C')}
                  </text>
                  <text x="650" y="168" textAnchor="middle" className="font-math text-[10.5px]" fill="var(--svg-cyan-sub)">
                    {renderSvgMath(`X_C = ${fmtNum(Math.abs(sol.ZC.im), 1)} Ω`)}
                  </text>
                  <text x="650" y="188" textAnchor="middle" className="font-math text-[10.5px] font-semibold" fill="var(--svg-cyan)">
                    {fmtPolar(sol.IC, 2, 'A')}
                  </text>
                </g>
              </svg>
            </div>

            {/* Verification & Susceptance Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
              <div className="p-3">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Suma escalar (Error común)</div>
                <div className="font-math text-base font-semibold text-[#BE123C] dark:text-rose-400 mt-0.5">
                  {fmtNum(sol.scalarCurrentSum, 2)} A
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  {scalarDiff > 0.05 ? (
                    `Difiere en ${fmtNum(scalarDiff, 2)} A al omitir desfases`
                  ) : (
                    <MathText text="I_L e I_C se compensan en resonancia" />
                  )}
                </div>
              </div>

              <div className="p-3">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Suma fasorial (LCK real)</div>
                <div className="font-math text-base font-semibold text-[#047857] dark:text-emerald-400 mt-0.5">
                  {fmtPolar(sol.ISum, 2, 'A')}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  <MathText text="Verificado: coincide con I_T del nodo" />
                </div>
              </div>

              <div className="p-3">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Susceptancia neta y FP</div>
                <div className="font-math text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  B = {fmtNum(sol.netSusceptance * 1000, 2)} mS · FP {fmtNum(sol.pf, 3)}
                </div>
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                  {sol.pfType} · P = {fmtNum(sol.avgPowerW, 1)} W
                </div>
              </div>
            </div>
          </div>

          {/* Admittance Breakdown Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Tabla comparativa: Impedancia (Z) frente a Admitancia (Y = 1/Z)
              </h3>
              <span className="font-math text-xs text-slate-500 dark:text-slate-400">
                <MathText text="Y_T = Y_R + Y_L + Y_C" />
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-4 font-semibold">Rama</th>
                    <th className="py-2 px-4 font-semibold">Impedancia (Z)</th>
                    <th className="py-2 px-4 font-semibold">Admitancia (Y)</th>
                    <th className="py-2 px-4 font-semibold">Corriente fasorial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-math">
                  <tr>
                    <td className="py-1.5 px-4 font-sans font-medium text-[#047857] dark:text-emerald-400">Resistiva (R)</td>
                    <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">{fmtNum(sol.ZR.re, 1)} Ω</td>
                    <td className="py-1.5 px-4 text-slate-900 dark:text-slate-100">{yRFmt.rect}</td>
                    <td className="py-1.5 px-4 text-slate-900 dark:text-slate-100">{fmtPolar(sol.IR, 2, 'A')}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-4 font-sans font-medium text-[#C2410C] dark:text-orange-400">Inductiva (L)</td>
                    <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">+j{fmtNum(sol.ZL.im, 1)} Ω</td>
                    <td className="py-1.5 px-4 text-slate-900 dark:text-slate-100">{yLFmt.rect}</td>
                    <td className="py-1.5 px-4 text-slate-900 dark:text-slate-100">{fmtPolar(sol.IL, 2, 'A')}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-4 font-sans font-medium text-[#0E7490] dark:text-cyan-400">Capacitiva (C)</td>
                    <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">−j{fmtNum(Math.abs(sol.ZC.im), 1)} Ω</td>
                    <td className="py-1.5 px-4 text-slate-900 dark:text-slate-100">{yCFmt.rect}</td>
                    <td className="py-1.5 px-4 text-slate-900 dark:text-slate-100">{fmtPolar(sol.IC, 2, 'A')}</td>
                  </tr>
                  <tr className="bg-slate-50/80 dark:bg-slate-800/50 font-semibold">
                    <td className="py-1.5 px-4 font-sans text-slate-900 dark:text-slate-100">Total equivalente</td>
                    <td className="py-1.5 px-4 text-slate-900 dark:text-slate-100">{fmtPolar(sol.ZT, 2, 'Ω')}</td>
                    <td className="py-1.5 px-4 text-[#1D4ED8] dark:text-blue-400">{yTFmt.rect}</td>
                    <td className="py-1.5 px-4 text-[#BE123C] dark:text-rose-400">{fmtPolar(sol.IT, 2, 'A')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <PhasorCanvas
            title="Diagrama fasorial de corrientes en el nodo"
            subtitle="Observa cómo I_L (−90°) e I_C (+90°) apuntan en sentidos opuestos al sumarse con I_R"
            vectors={phasorVectors}
            allowPolygon={true}
            polygonLabel="Polígono LCK"
            highlightedIds={activeHighlights}
            freqHz={freqHz}
          />
        </div>

        {/* RIGHT PANEL */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Parámetros de la red paralela
              </h2>
              <span className="font-math text-xs text-slate-500 dark:text-slate-400">
                f = {freqHz} Hz
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <ParamSlider
                label={sourceType === 'voltage' ? 'Voltaje fuente' : 'Corriente fuente'}
                symbol={sourceType === 'voltage' ? 'E' : 'I_T'}
                value={sourceMag}
                min={sourceType === 'voltage' ? 20 : 1}
                max={sourceType === 'voltage' ? 240 : 20}
                step={sourceType === 'voltage' ? 5 : 0.5}
                unit={sourceType === 'voltage' ? 'V rms' : 'A rms'}
                accentColor={sourceType === 'voltage' ? 'var(--svg-blue)' : 'var(--svg-rose)'}
                onChange={setSourceMag}
              />
              <ParamSlider
                label="Fase fuente"
                symbol="θ"
                value={sourceAngle}
                min={-90}
                max={90}
                step={5}
                unit="°"
                accentColor="var(--svg-blue)"
                onChange={setSourceAngle}
              />
              <ParamSlider
                label="Frecuencia"
                symbol="f"
                value={freqHz}
                min={20}
                max={120}
                step={5}
                unit="Hz"
                accentColor="var(--svg-text)"
                onChange={setFreqHz}
              />
              <ParamSlider
                label="Resistencia"
                symbol="R"
                value={rOhm}
                min={10}
                max={150}
                step={5}
                unit="Ω"
                accentColor="var(--svg-green)"
                onChange={setROhm}
              />
              <ParamSlider
                label="Inductancia"
                symbol="L"
                value={lMilliH}
                min={20}
                max={300}
                step={5}
                unit="mH"
                accentColor="var(--svg-orange)"
                onChange={setLMilliH}
              />
              <ParamSlider
                label="Capacitancia"
                symbol="C"
                value={cMicroF}
                min={10}
                max={200}
                step={5}
                unit="µF"
                accentColor="var(--svg-cyan)"
                onChange={setCMicroF}
              />
            </div>
          </div>

          <StepDeck
            heading="Procedimiento guiado LCK en AC"
            steps={steps}
            currentStep={currentStep}
            onStepChange={setCurrentStep}
          />
        </div>
      </div>
    </div>
  );
};
