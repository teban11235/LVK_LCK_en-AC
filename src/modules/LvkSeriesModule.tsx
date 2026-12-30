import React, { useMemo, useState } from 'react';
import {
  angleDeg,
  fmtNum,
  fmtPolar,
  fmtRect,
  mag,
  solveSeriesRlc,
} from '../utils/complex';
import { PhasorCanvas, PhasorVector } from '../components/PhasorCanvas';
import { StepDeck, TeachingStep } from '../components/StepDeck';
import { ParamSlider } from '../components/ParamSlider';
import { MathText, renderSvgMath } from '../components/MathText';

interface Preset {
  name: string;
  vsMag: number;
  vsAngle: number;
  freqHz: number;
  rOhm: number;
  lMilliH: number;
  cMicroF: number;
}

const PRESETS: Preset[] = [
  {
    name: 'RLC Inductivo (Clase)',
    vsMag: 120,
    vsAngle: 0,
    freqHz: 60,
    rOhm: 20,
    lMilliH: 100,
    cMicroF: 150,
  },
  {
    name: 'RLC Capacitivo',
    vsMag: 120,
    vsAngle: 0,
    freqHz: 60,
    rOhm: 18,
    lMilliH: 45,
    cMicroF: 65,
  },
  {
    name: 'Resonancia (X_L ≈ X_C)',
    vsMag: 100,
    vsAngle: 0,
    freqHz: 60,
    rOhm: 25,
    lMilliH: 100,
    cMicroF: 70,
  },
  {
    name: 'Referencia desfasada',
    vsMag: 100,
    vsAngle: 30,
    freqHz: 50,
    rOhm: 30,
    lMilliH: 120,
    cMicroF: 100,
  },
];

export const LvkSeriesModule: React.FC = () => {
  const [vsMag, setVsMag] = useState(120);
  const [vsAngle, setVsAngle] = useState(0);
  const [freqHz, setFreqHz] = useState(60);
  const [rOhm, setROhm] = useState(20);
  const [lMilliH, setLMilliH] = useState(100);
  const [cMicroF, setCMicroF] = useState(150);
  const [currentStep, setCurrentStep] = useState(0);

  const sol = useMemo(
    () =>
      solveSeriesRlc({
        vsMag,
        vsAngle,
        freqHz,
        rOhm,
        lMilliH,
        cMicroF,
      }),
    [vsMag, vsAngle, freqHz, rOhm, lMilliH, cMicroF]
  );

  const applyPreset = (p: Preset) => {
    setVsMag(p.vsMag);
    setVsAngle(p.vsAngle);
    setFreqHz(p.freqHz);
    setROhm(p.rOhm);
    setLMilliH(p.lMilliH);
    setCMicroF(p.cMicroF);
    setCurrentStep(0);
  };

  const steps: TeachingStep[] = useMemo(
    () => [
      {
        title: 'Convertir la fuente a fasor RMS',
        formula: 'V_s = V_rms ∠ θ_s',
        result: `V_s = ${fmtPolar(sol.Vs, 1, 'V')} = ${fmtRect(sol.Vs, 1, 'V')}`,
        note: `Frecuencia f = ${freqHz} Hz (ω = 2πf = ${fmtNum(sol.omega, 1)} rad/s). La fuente fija la referencia de fase de la malla.`,
        highlightIds: ['Vs'],
      },
      {
        title: 'Sustituir cada elemento por su impedancia compleja',
        formula: 'Z_R = R,   Z_L = jωL,   Z_C = −j/(ωC)',
        result: `Z_R = ${fmtNum(sol.ZR.re, 1)} Ω · Z_L = +j${fmtNum(sol.ZL.im, 1)} Ω · Z_C = −j${fmtNum(Math.abs(sol.ZC.im), 1)} Ω`,
        note: 'Los inductores adelantan la tensión +90° (+j) y los capacitores la retrasan −90° (−j).',
        highlightIds: ['ZR', 'ZL', 'ZC'],
      },
      {
        title: 'Determinar la impedancia total en serie',
        formula: 'Z_T = Z_R + Z_L + Z_C = R + j(X_L − X_C)',
        result: `Z_T = ${fmtRect(sol.ZT, 2, 'Ω')} = ${fmtPolar(sol.ZT, 2, 'Ω')}`,
        note: 'Las reactancias inductiva y capacitiva se oponen directamente en el eje imaginario.',
        highlightIds: ['ZR', 'ZL', 'ZC'],
      },
      {
        title: 'Calcular la corriente común de malla',
        formula: 'I = V_s / Z_T',
        result: `I = ${fmtPolar(sol.I, 2, 'A')} = ${fmtRect(sol.I, 2, 'A')}`,
        note: 'Al ser un circuito en serie, exactamente la misma corriente fasorial I atraviesa R, L y C.',
        highlightIds: ['I', 'Vs'],
      },
      {
        title: 'Obtener las caídas de voltaje fasoriales',
        formula: 'V_k = I · Z_k',
        result: `V_R = ${fmtPolar(sol.VR, 1, 'V')} · V_L = ${fmtPolar(sol.VL, 1, 'V')} · V_C = ${fmtPolar(sol.VC, 1, 'V')}`,
        note: 'Observe que V_L y V_C presentan 180° de desfase entre sí, pudiendo superar individualmente a la fuente.',
        highlightIds: ['VR', 'VL', 'VC'],
      },
      {
        title: 'Verificar la LVK en componentes rectangulares',
        formula: 'ΣV_k = V_R + V_L + V_C = V_s',
        result: `ΣV_k = ${fmtRect(sol.VSum, 1, 'V')} = ${fmtPolar(sol.VSum, 1, 'V')}`,
        note: `Comprobación exacta: la suma fasorial iguala ${fmtNum(mag(sol.Vs), 1)} V, mientras que la suma escalar errónea daría ${fmtNum(sol.scalarVoltageSum, 1)} V.`,
        highlightIds: ['Vs', 'VR', 'VL', 'VC'],
      },
      {
        title: 'Factor de potencia y potencia promedio real',
        formula: 'FP = cos(θ_Z)   ·   P = V_rms · I_rms · FP',
        result: `FP = ${fmtNum(sol.pf, 3)} (${sol.pfType}) · P = ${fmtNum(sol.avgPowerW, 1)} W`,
        note: `El ángulo de Z_T (${fmtNum(sol.pfAngleDeg, 1)}°) determina el desfase entre tensión y corriente. Solo la resistencia disipa potencia promedio real.`,
        highlightIds: ['Vs', 'I'],
      },
    ],
    [sol, freqHz]
  );

  const activeHighlights = steps[currentStep]?.highlightIds ?? [];
  const isHighlighted = (id: string) =>
    activeHighlights.length === 0 || activeHighlights.includes(id);

  const vMax = Math.max(mag(sol.Vs), mag(sol.VR), mag(sol.VL), mag(sol.VC), 1);
  const iMag = Math.max(mag(sol.I), 0.01);
  const iScale = (vMax * 0.55) / iMag;

  const phasorVectors: PhasorVector[] = [
    { id: 'VR', label: 'V_R', value: sol.VR, color: 'var(--svg-green)', unit: 'V', isPolygonPart: true },
    { id: 'VL', label: 'V_L', value: sol.VL, color: 'var(--svg-orange)', unit: 'V', isPolygonPart: true },
    { id: 'VC', label: 'V_C', value: sol.VC, color: 'var(--svg-cyan)', unit: 'V', isPolygonPart: true },
    { id: 'Vs', label: 'V_s', value: sol.Vs, color: 'var(--svg-blue)', unit: 'V', isResultant: true },
    {
      id: 'I',
      label: 'I (esc.)',
      value: sol.I,
      color: 'var(--svg-rose)',
      unit: 'A',
      dashed: true,
      scaleFactor: iScale,
    },
  ];

  const scalarDiff = Math.abs(sol.scalarVoltageSum - mag(sol.Vs));

  return (
    <div className="space-y-4 flex-1 flex flex-col">
      {/* Module Title + Didactic Presets */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            LVK en Circuitos AC en Serie (Fasores RLC)
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            En una malla cerrada de corriente alterna la corriente es común, pero las caídas de tensión se suman como vectores complejos:{' '}
            <MathText text="ΣV_k = 0" className="font-math font-semibold text-slate-800 dark:text-slate-200" />.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-[#1D4ED8] dark:hover:border-blue-400 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <MathText text={preset.name} />
            </button>
          ))}
        </div>
      </div>

      {/* Full-Width Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch flex-1">
        {/* LEFT STAGE */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Esquema de malla RLC en serie
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 font-math">
                <span>I = {fmtPolar(sol.I, 2, 'A')}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>
                  <MathText text={`Z_T = ${fmtPolar(sol.ZT, 1, 'Ω')}`} />
                </span>
              </div>
            </div>

            <div className="bg-whiteboard-grid p-2.5">
              <svg
                viewBox="0 0 760 305"
                className="w-full h-auto max-h-[305px] 2xl:max-h-[345px] block"
                role="img"
                aria-label="Circuito RLC en serie con fuente de voltaje AC y tres impedancias"
              >
                {/* Structural wires */}
                <path
                  d="M 118 132 L 118 82 L 228 82 M 328 82 L 428 82 M 528 82 L 642 82 L 642 122 M 642 204 L 642 256 L 118 256 L 118 190"
                  fill="none"
                  stroke="var(--svg-wire)"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Animated current flow ONLY along open conductor segments (never through boxes) */}
                <path
                  d="M 118 132 L 118 82 L 228 82 M 328 82 L 428 82 M 528 82 L 642 82 L 642 122 M 642 204 L 642 256 L 118 256 L 118 190"
                  fill="none"
                  stroke="var(--svg-rose)"
                  strokeWidth={2}
                  opacity={isHighlighted('I') ? 0.6 : 0.2}
                  className="animate-current-flow"
                />

                {/* Loop current arrow I: strictly to the right of left vertical wire (x=118) */}
                <g opacity={isHighlighted('I') ? 1 : 0.45}>
                  <line x1="134" y1="100" x2="200" y2="100" stroke="var(--svg-rose)" strokeWidth={2.2} />
                  <polygon points="207,100 196,95 196,105" fill="var(--svg-rose)" />
                  <text
                    x="134"
                    y="120"
                    textAnchor="start"
                    className="font-math text-[12px] font-semibold"
                    fill="var(--svg-rose)"
                  >
                    I = {fmtPolar(sol.I, 2, 'A')}
                  </text>
                </g>

                {/* AC Voltage Source Vs */}
                <g opacity={isHighlighted('Vs') ? 1 : 0.5}>
                  <circle
                    cx="118"
                    cy="161"
                    r="28"
                    fill="var(--svg-blue-bg)"
                    stroke="var(--svg-blue)"
                    strokeWidth={isHighlighted('Vs') ? 2.6 : 1.8}
                  />
                  <path
                    d="M 103 161 Q 110.5 147, 118 161 T 133 161"
                    fill="none"
                    stroke="var(--svg-blue)"
                    strokeWidth={2.2}
                  />
                  <text x="80" y="136" className="font-math text-[14px] font-bold" fill="var(--svg-blue)">+</text>
                  <text x="81" y="196" className="font-math text-[14px] font-bold" fill="var(--svg-blue)">−</text>
                  <text x="70" y="164" textAnchor="end" className="font-math text-[13px] font-bold" fill="var(--svg-blue)">
                    {renderSvgMath('V_s')}
                  </text>
                  <text x="156" y="165" textAnchor="start" className="font-math text-[12px] font-medium" fill="var(--svg-text)">
                    {fmtPolar(sol.Vs, 0, 'V')}
                  </text>
                </g>

                {/* Ground symbol */}
                <g stroke="var(--svg-wire)" strokeWidth={2}>
                  <line x1="118" y1="256" x2="118" y2="274" />
                  <line x1="103" y1="274" x2="133" y2="274" />
                  <line x1="108" y1="280" x2="128" y2="280" />
                  <line x1="113" y1="286" x2="123" y2="286" />
                </g>

                {/* Impedance ZR */}
                <g opacity={isHighlighted('ZR') || isHighlighted('VR') ? 1 : 0.55}>
                  <rect
                    x="228"
                    y="60"
                    width="100"
                    height="44"
                    rx="7"
                    fill="var(--svg-green-bg)"
                    stroke="var(--svg-green)"
                    strokeWidth={isHighlighted('ZR') || isHighlighted('VR') ? 2.5 : 1.6}
                  />
                  <text x="278" y="79" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-green)">
                    {renderSvgMath('Z_R')}
                  </text>
                  <text x="278" y="95" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-green-sub)">
                    {fmtNum(sol.ZR.re, 1)} Ω
                  </text>
                  {/* Polarity signs well below VR readout */}
                  <text x="232" y="51" className="font-math text-[13px] font-bold" fill="var(--svg-green)">+</text>
                  <text x="318" y="51" className="font-math text-[13px] font-bold" fill="var(--svg-green)">−</text>
                  {/* VR voltage readout on clean upper row */}
                  <text x="278" y="25" textAnchor="middle" className="font-math text-[12px] font-semibold" fill="var(--svg-green)">
                    {renderSvgMath(`V_R = ${fmtPolar(sol.VR, 1, 'V')}`)}
                  </text>
                </g>

                {/* Impedance ZL */}
                <g opacity={isHighlighted('ZL') || isHighlighted('VL') ? 1 : 0.55}>
                  <rect
                    x="428"
                    y="60"
                    width="100"
                    height="44"
                    rx="7"
                    fill="var(--svg-orange-bg)"
                    stroke="var(--svg-orange)"
                    strokeWidth={isHighlighted('ZL') || isHighlighted('VL') ? 2.5 : 1.6}
                  />
                  <text x="478" y="79" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath('Z_L')}
                  </text>
                  <text x="478" y="95" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-orange-sub)">
                    +j{fmtNum(sol.ZL.im, 1)} Ω
                  </text>
                  {/* Polarity signs well below VL readout */}
                  <text x="432" y="51" className="font-math text-[13px] font-bold" fill="var(--svg-orange)">+</text>
                  <text x="518" y="51" className="font-math text-[13px] font-bold" fill="var(--svg-orange)">−</text>
                  {/* VL voltage readout on clean upper row (200px clear from VR) */}
                  <text x="478" y="25" textAnchor="middle" className="font-math text-[12px] font-semibold" fill="var(--svg-orange)">
                    {renderSvgMath(`V_L = ${fmtPolar(sol.VL, 1, 'V')}`)}
                  </text>
                </g>

                {/* Impedance ZC (vertical right branch with generous right margin for + / −) */}
                <g opacity={isHighlighted('ZC') || isHighlighted('VC') ? 1 : 0.55}>
                  <rect
                    x="602"
                    y="122"
                    width="80"
                    height="82"
                    rx="7"
                    fill="var(--svg-cyan-bg)"
                    stroke="var(--svg-cyan)"
                    strokeWidth={isHighlighted('ZC') || isHighlighted('VC') ? 2.5 : 1.6}
                  />
                  <text x="642" y="157" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath('Z_C')}
                  </text>
                  <text x="642" y="175" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-cyan-sub)">
                    −j{fmtNum(Math.abs(sol.ZC.im), 1)} Ω
                  </text>
                  <text x="694" y="136" className="font-math text-[13px] font-bold" fill="var(--svg-cyan)">+</text>
                  <text x="694" y="200" className="font-math text-[13px] font-bold" fill="var(--svg-cyan)">−</text>
                  {/* VC readout strictly inside right interior zone, completely clear of KVL equation */}
                  <text x="588" y="156" textAnchor="end" className="font-math text-[12px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath('V_C')}
                  </text>
                  <text x="588" y="175" textAnchor="end" className="font-math text-[12px] font-semibold" fill="var(--svg-cyan)">
                    {fmtPolar(sol.VC, 1, 'V')}
                  </text>
                </g>

                {/* Total impedance ZT (bottom-left interior) */}
                <g>
                  <line x1="156" y1="220" x2="226" y2="220" stroke="var(--svg-wire)" strokeWidth={1.6} />
                  <polygon points="232,220 222,216 222,224" fill="var(--svg-wire)" />
                  <text x="156" y="242" textAnchor="start" className="font-math text-[11.5px] font-semibold" fill="var(--svg-text)">
                    {renderSvgMath(`Z_T = ${fmtRect(sol.ZT, 1, 'Ω')}`)}
                  </text>
                </g>

                {/* KVL Loop equation cleanly placed in bottom-right interior, clear of ZT and VC */}
                <text x="588" y="242" textAnchor="end" className="font-math text-[12px] font-medium" fill="var(--svg-muted)">
                  {renderSvgMath('V_s − V_R − V_L − V_C = 0')}
                </text>
              </svg>
            </div>

            {/* Key Verification Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
              <div className="p-3">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Suma escalar (Error común)</div>
                <div className="font-math text-base font-semibold text-[#BE123C] dark:text-rose-400 mt-0.5">
                  {fmtNum(sol.scalarVoltageSum, 1)} V
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  {scalarDiff > 0.5 ? (
                    <MathText text={`Excede a V_s en ${fmtNum(scalarDiff, 1)} V por ignorar fases`} />
                  ) : (
                    <MathText text="Coincide solo cuando X_L ≈ X_C" />
                  )}
                </div>
              </div>

              <div className="p-3">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Suma fasorial (LVK real)</div>
                <div className="font-math text-base font-semibold text-[#047857] dark:text-emerald-400 mt-0.5">
                  {fmtPolar(sol.VSum, 1, 'V')}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  <MathText text="Verificado: coincide exactamente con V_s" />
                </div>
              </div>

              <div className="p-3">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Potencia real y Factor de Potencia</div>
                <div className="font-math text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmtNum(sol.avgPowerW, 1)} W · FP {fmtNum(sol.pf, 3)}
                </div>
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                  Estado: {sol.pfType} (θ = {fmtNum(angleDeg(sol.ZT), 1)}°)
                </div>
              </div>
            </div>
          </div>

          <PhasorCanvas
            title="Diagrama fasorial de voltajes y corriente"
            subtitle="Cambia a «Polígono LVK» para comprobar visualmente cómo V_R + V_L + V_C cierran sobre V_s"
            vectors={phasorVectors}
            allowPolygon={true}
            polygonLabel="Polígono LVK"
            highlightedIds={activeHighlights}
            freqHz={freqHz}
          />
        </div>

        {/* RIGHT PANEL */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Parámetros del circuito
              </h2>
              <span className="font-math text-xs text-slate-500 dark:text-slate-400">
                ω = {fmtNum(sol.omega, 1)} rad/s
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <ParamSlider
                label="Voltaje fuente"
                symbol="V_s"
                value={vsMag}
                min={20}
                max={240}
                step={5}
                unit="V rms"
                accentColor="var(--svg-blue)"
                onChange={setVsMag}
              />
              <ParamSlider
                label="Fase fuente"
                symbol="θ_s"
                value={vsAngle}
                min={-90}
                max={90}
                step={5}
                unit="°"
                accentColor="var(--svg-blue)"
                onChange={setVsAngle}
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
                min={5}
                max={100}
                step={1}
                unit="Ω"
                accentColor="var(--svg-green)"
                onChange={setROhm}
              />
              <ParamSlider
                label="Inductancia"
                symbol="L"
                value={lMilliH}
                min={10}
                max={250}
                step={5}
                unit="mH"
                accentColor="var(--svg-orange)"
                onChange={setLMilliH}
              />
              <ParamSlider
                label="Capacitancia"
                symbol="C"
                value={cMicroF}
                min={20}
                max={300}
                step={5}
                unit="µF"
                accentColor="var(--svg-cyan)"
                onChange={setCMicroF}
              />
            </div>
          </div>

          <StepDeck
            heading="Procedimiento guiado LVK en AC"
            steps={steps}
            currentStep={currentStep}
            onStepChange={setCurrentStep}
          />
        </div>
      </div>
    </div>
  );
};
