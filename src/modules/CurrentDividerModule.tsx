import React, { useMemo, useState } from 'react';
import {
  add,
  c,
  div,
  fmtNum,
  fmtPolar,
  fmtRect,
  fromPolar,
  mag,
  mul,
  xcFromC,
  xlFromL,
} from '../utils/complex';
import { PhasorCanvas, PhasorVector } from '../components/PhasorCanvas';
import { StepDeck, TeachingStep } from '../components/StepDeck';
import { ParamSlider } from '../components/ParamSlider';
import { MathText, renderSvgMath } from '../components/MathText';

export const CurrentDividerModule: React.FC = () => {
  const [itMag, setItMag] = useState(10);
  const [itAngle, setItAngle] = useState(0);
  const [freqHz, setFreqHz] = useState(60);
  const [r1Ohm, setR1Ohm] = useState(12);
  const [l1MilliH, setL1MilliH] = useState(40);
  const [r2Ohm, setR2Ohm] = useState(0);
  const [c2MicroF, setC2MicroF] = useState(120);
  const [currentStep, setCurrentStep] = useState(0);

  const calc = useMemo(() => {
    const IT = fromPolar(itMag, itAngle);
    const xL1 = xlFromL(freqHz, l1MilliH);
    const xC2 = xcFromC(freqHz, c2MicroF);

    const Z1 = c(r1Ohm, xL1);
    const Z2 = c(r2Ohm, -xC2);
    const Zsum = add(Z1, Z2);

    const ratio1 = div(Z2, Zsum);
    const ratio2 = div(Z1, Zsum);

    const I1 = mul(IT, ratio1);
    const I2 = mul(IT, ratio2);
    const ISum = add(I1, I2);

    return { IT, xL1, xC2, Z1, Z2, Zsum, ratio1, ratio2, I1, I2, ISum };
  }, [itMag, itAngle, freqHz, r1Ohm, l1MilliH, r2Ohm, c2MicroF]);

  const applyPreset = (type: 'rl_c' | 'rl_rc' | 'near_res') => {
    if (type === 'rl_c') {
      setItMag(10);
      setItAngle(0);
      setFreqHz(60);
      setR1Ohm(12);
      setL1MilliH(40);
      setR2Ohm(0);
      setC2MicroF(120);
    } else if (type === 'rl_rc') {
      setItMag(12);
      setItAngle(0);
      setFreqHz(60);
      setR1Ohm(15);
      setL1MilliH(50);
      setR2Ohm(10);
      setC2MicroF(100);
    } else {
      setItMag(8);
      setItAngle(0);
      setFreqHz(60);
      setR1Ohm(6);
      setL1MilliH(55);
      setR2Ohm(0);
      setC2MicroF(125);
    }
    setCurrentStep(0);
  };

  const steps: TeachingStep[] = useMemo(
    () => [
      {
        title: 'Verificar dos ramas en paralelo y corriente total I_T',
        formula: 'I_T = I_1 + I_2',
        result: `I_T = ${fmtPolar(calc.IT, 2, 'A')} = ${fmtRect(calc.IT, 2, 'A')}`,
        note: 'La regla divisora de corriente directa aplica a exactamente dos ramas equivalentes en paralelo con I_T conocida.',
        highlightIds: ['IT'],
      },
      {
        title: 'Reducir la Rama 1 (elementos en serie R_1 + L_1)',
        formula: 'Z_1 = Z_{R1} + Z_{L1} = R_1 + jX_{L1}',
        result: `Z_1 = ${fmtRect(calc.Z1, 2, 'Ω')} = ${fmtPolar(calc.Z1, 2, 'Ω')}`,
        note: 'Siempre que una rama contiene elementos en serie, primero se obtiene su impedancia equivalente Z_{rama} = ΣZ.',
        highlightIds: ['I1'],
      },
      {
        title: r2Ohm > 0 ? 'Reducir la Rama 2 (R_2 + C_2)' : 'Expresar la Rama 2 (Capacitiva pura)',
        formula: r2Ohm > 0 ? 'Z_2 = R_2 − jX_{C2}' : 'Z_2 = −jX_{C2}',
        result: `Z_2 = ${fmtRect(calc.Z2, 2, 'Ω')} = ${fmtPolar(calc.Z2, 2, 'Ω')}`,
        note: 'Observa que el ángulo de una rama capacitiva pura es −90°, provocando un gran desfase entre las corrientes.',
        highlightIds: ['I2'],
      },
      {
        title: 'Calcular el denominador común (Z_1 + Z_2)',
        formula: 'Z_1 + Z_2 = (R_1 + R_2) + j(X_{L1} − X_{C2})',
        result: `Z_1 + Z_2 = ${fmtRect(calc.Zsum, 2, 'Ω')} = ${fmtPolar(calc.Zsum, 2, 'Ω')}`,
        note: '¡Atención! Si X_{L1} ≈ X_{C2}, |Z_1 + Z_2| se vuelve pequeño y las corrientes de rama pueden ser mayores que I_T.',
        highlightIds: ['IT', 'I1', 'I2'],
      },
      {
        title: 'Aplicar la regla divisora (impedancia opuesta en el numerador)',
        formula: 'I_1 = I_T · [Z_2 / (Z_1 + Z_2)]   ·   I_2 = I_T · [Z_1 / (Z_1 + Z_2)]',
        result: `I_1 = ${fmtPolar(calc.I1, 2, 'A')}  ·  I_2 = ${fmtPolar(calc.I2, 2, 'A')}`,
        note: 'Recuerda: la corriente en una rama es proporcional a la impedancia de la OTRA rama. No necesitan estar en fase.',
        highlightIds: ['I1', 'I2'],
      },
      {
        title: 'Verificar LCK en componentes rectangulares',
        formula: 'I_T = I_1 + I_2',
        result: `(${fmtRect(calc.I1, 2)}) + (${fmtRect(calc.I2, 2)}) = ${fmtRect(calc.ISum, 2, 'A')}`,
        note: `Suma fasorial = ${fmtPolar(calc.ISum, 2, 'A')} (coincide con I_T). Suma escalar sería ${fmtNum(mag(calc.I1) + mag(calc.I2), 2)} A.`,
        highlightIds: ['IT', 'I1', 'I2'],
      },
    ],
    [calc, r2Ohm]
  );

  const activeHighlights = steps[currentStep]?.highlightIds ?? [];
  const isHighlighted = (id: string) =>
    activeHighlights.length === 0 || activeHighlights.includes(id);

  const phasorVectors: PhasorVector[] = [
    { id: 'I1', label: 'I_1 (RL)', value: calc.I1, color: 'var(--svg-orange)', unit: 'A', isPolygonPart: true },
    { id: 'I2', label: 'I_2 (C)', value: calc.I2, color: 'var(--svg-cyan)', unit: 'A', isPolygonPart: true },
    { id: 'IT', label: 'I_T', value: calc.IT, color: 'var(--svg-rose)', unit: 'A', isResultant: true },
  ];

  const scalarSum = mag(calc.I1) + mag(calc.I2);

  return (
    <div className="space-y-4 flex-1 flex flex-col">
      {/* Header + Presets */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Divisor de Corriente en AC (Dos Ramas Complejas)
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Determina directamente la corriente fasorial en cada rama paralela usando la impedancia opuesta:{' '}
            <MathText text="I_1 = I_T · Z_2 / (Z_1 + Z_2)" className="font-math font-semibold text-slate-800 dark:text-slate-200" />.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('rl_c')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-[#1D4ED8] dark:hover:border-blue-400 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Ejemplo guiado (RL || C)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('rl_rc')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-[#1D4ED8] dark:hover:border-blue-400 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Dos ramas compuestas (RL || RC)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('near_res')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-[#1D4ED8] dark:hover:border-blue-400 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Amplificación por desfase
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch flex-1">
        {/* LEFT STAGE */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Red paralela de dos ramas con reducción previa
              </h2>
              <div className="font-math text-xs text-slate-600 dark:text-slate-300">
                <MathText text={`I_T = ${fmtPolar(calc.IT, 2, 'A')}`} />
              </div>
            </div>

            <div className="bg-whiteboard-grid p-2.5">
              <svg
                viewBox="0 0 760 300"
                className="w-full h-auto max-h-[300px] 2xl:max-h-[340px] block"
                role="img"
                aria-label="Divisor de corriente en AC con dos ramas en paralelo"
              >
                <line x1="42" y1="150" x2="188" y2="150" stroke="var(--svg-wire)" strokeWidth={2.4} />
                <line x1="592" y1="150" x2="718" y2="150" stroke="var(--svg-wire)" strokeWidth={2.4} />
                <line x1="188" y1="76" x2="188" y2="224" stroke="var(--svg-wire)" strokeWidth={2.3} />
                <line x1="592" y1="76" x2="592" y2="224" stroke="var(--svg-wire)" strokeWidth={2.3} />

                <line x1="188" y1="76" x2="275" y2="76" stroke="var(--svg-wire)" strokeWidth={2.2} />
                <line x1="369" y1="76" x2="411" y2="76" stroke="var(--svg-wire)" strokeWidth={2.2} />
                <line x1="505" y1="76" x2="592" y2="76" stroke="var(--svg-wire)" strokeWidth={2.2} />

                <line x1="188" y1="224" x2="310" y2="224" stroke="var(--svg-wire)" strokeWidth={2.2} />
                <line x1="470" y1="224" x2="592" y2="224" stroke="var(--svg-wire)" strokeWidth={2.2} />

                <circle cx="188" cy="150" r={5} fill="var(--svg-node)" />
                <circle cx="592" cy="150" r={5} fill="var(--svg-node)" />

                {/* IT entering arrow & readout strictly left of split rail (x=188) */}
                <g opacity={isHighlighted('IT') ? 1 : 0.45}>
                  <line x1="60" y1="132" x2="148" y2="132" stroke="var(--svg-rose)" strokeWidth={2.4} />
                  <polygon points="156,132 144,127 144,137" fill="var(--svg-rose)" />
                  <text x="108" y="118" textAnchor="middle" className="font-math text-[12px] font-bold" fill="var(--svg-rose)">
                    {renderSvgMath('I_T')}
                  </text>
                  <text x="108" y="174" textAnchor="middle" className="font-math text-[11.5px] font-semibold" fill="var(--svg-rose)">
                    {fmtPolar(calc.IT, 2, 'A')}
                  </text>
                </g>

                {/* IT exiting arrow */}
                <g opacity={isHighlighted('IT') ? 1 : 0.45}>
                  <line x1="616" y1="132" x2="692" y2="132" stroke="var(--svg-rose)" strokeWidth={2.2} />
                  <polygon points="700,132 688,127 688,137" fill="var(--svg-rose)" />
                  <text x="656" y="118" textAnchor="middle" className="font-math text-[12px] font-bold" fill="var(--svg-rose)">
                    {renderSvgMath('I_T')}
                  </text>
                </g>

                {/* Branch 1 dashed reduction box Z1 */}
                <g opacity={isHighlighted('I1') ? 1 : 0.5}>
                  <rect
                    x="260"
                    y="42"
                    width="260"
                    height="72"
                    rx="10"
                    fill="var(--svg-orange-bg)"
                    fillOpacity="0.45"
                    stroke="var(--svg-orange)"
                    strokeWidth={1.6}
                    strokeDasharray="5 4"
                  />
                  <text x="390" y="28" textAnchor="middle" className="font-math text-[12px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath(`Z_1 = ${fmtRect(calc.Z1, 1, 'Ω')} = ${fmtPolar(calc.Z1, 1, 'Ω')}`)}
                  </text>

                  <rect x="275" y="54" width="94" height="44" rx="7" fill="var(--svg-green-bg)" stroke="var(--svg-green)" strokeWidth={2} />
                  <text x="322" y="72" textAnchor="middle" className="font-math text-[12.5px] font-bold" fill="var(--svg-green)">
                    {renderSvgMath('R_1')}
                  </text>
                  <text x="322" y="88" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-green-sub)">
                    {r1Ohm} Ω
                  </text>

                  <rect x="411" y="54" width="94" height="44" rx="7" fill="var(--svg-orange-bg)" stroke="var(--svg-orange)" strokeWidth={2} />
                  <text x="458" y="72" textAnchor="middle" className="font-math text-[12.5px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath('Z_{L1}')}
                  </text>
                  <text x="458" y="88" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-orange-sub)">
                    +j{fmtNum(calc.xL1, 1)} Ω
                  </text>

                  <line x1="202" y1="60" x2="244" y2="60" stroke="var(--svg-orange)" strokeWidth={2.2} />
                  <polygon points="251,60 240,55 240,65" fill="var(--svg-orange)" />
                  <text x="224" y="48" textAnchor="middle" className="font-math text-[12px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath('I_1')}
                  </text>
                  <text x="390" y="136" textAnchor="middle" className="font-math text-[12.5px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath(`I_1 = ${fmtPolar(calc.I1, 2, 'A')}`)}
                  </text>
                </g>

                {/* Branch 2 box Z2 */}
                <g opacity={isHighlighted('I2') ? 1 : 0.5}>
                  <rect
                    x="310"
                    y="194"
                    width="160"
                    height="60"
                    rx="8"
                    fill="var(--svg-cyan-bg)"
                    stroke="var(--svg-cyan)"
                    strokeWidth={2.2}
                  />
                  <text x="390" y="218" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath(r2Ohm > 0 ? 'Z_2 (R_2 + C_2)' : 'Z_2 (Rama C_2)')}
                  </text>
                  <text x="390" y="238" textAnchor="middle" className="font-math text-[11.5px]" fill="var(--svg-cyan-sub)">
                    {fmtRect(calc.Z2, 1, 'Ω')}
                  </text>

                  <line x1="202" y1="208" x2="248" y2="208" stroke="var(--svg-cyan)" strokeWidth={2.2} />
                  <polygon points="255,208 244,203 244,213" fill="var(--svg-cyan)" />
                  <text x="226" y="196" textAnchor="middle" className="font-math text-[12px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath('I_2')}
                  </text>
                  <text x="390" y="278" textAnchor="middle" className="font-math text-[12.5px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath(`I_2 = ${fmtPolar(calc.I2, 2, 'A')}`)}
                  </text>
                </g>
              </svg>
            </div>

            {/* Inverse Ratio Comparison Bar */}
            <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">
                  <MathText text="Rama 1 · I_1 = I_T · Z_2/(Z_1+Z_2)" />
                </span>
                <span className="font-math font-semibold text-[#C2410C] dark:text-orange-400">
                  {fmtPolar(calc.I1, 2, 'A')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">
                  <MathText text="Rama 2 · I_2 = I_T · Z_1/(Z_1+Z_2)" />
                </span>
                <span className="font-math font-semibold text-[#0E7490] dark:text-cyan-400">
                  {fmtPolar(calc.I2, 2, 'A')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Comprobación LCK (vs. Escalar)</span>
                <span className="font-math font-semibold text-[#047857] dark:text-emerald-400">
                  {fmtPolar(calc.ISum, 2, 'A')}{' '}
                  <span className="text-slate-500 dark:text-slate-400 font-normal">
                    (esc: {fmtNum(scalarSum, 2)} A)
                  </span>
                </span>
              </div>
            </div>
          </div>

          <PhasorCanvas
            title="Diagrama fasorial del divisor de corriente"
            subtitle="I_1 e I_2 tienen ángulos de fase distintos, pero su suma vectorial cierra exactamente en I_T"
            vectors={phasorVectors}
            allowPolygon={true}
            polygonLabel="Polígono I_1 + I_2 = I_T"
            highlightedIds={activeHighlights}
            freqHz={freqHz}
          />
        </div>

        {/* RIGHT PANEL */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Parámetros de ambas ramas
              </h2>
              <span className="font-math text-xs text-slate-500 dark:text-slate-400">
                <MathText text={`Z_1+Z_2 = ${fmtPolar(calc.Zsum, 1, 'Ω')}`} />
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <ParamSlider
                label="Corriente total"
                symbol="I_T"
                value={itMag}
                min={2}
                max={30}
                step={1}
                unit="A rms"
                accentColor="var(--svg-rose)"
                onChange={setItMag}
              />
              <ParamSlider
                label="Fase de I_T"
                symbol="θ_I"
                value={itAngle}
                min={-90}
                max={90}
                step={5}
                unit="°"
                accentColor="var(--svg-rose)"
                onChange={setItAngle}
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
                label="Resistencia Rama 1"
                symbol="R_1"
                value={r1Ohm}
                min={2}
                max={60}
                step={1}
                unit="Ω"
                accentColor="var(--svg-green)"
                onChange={setR1Ohm}
              />
              <ParamSlider
                label="Inductancia Rama 1"
                symbol="L_1"
                value={l1MilliH}
                min={10}
                max={180}
                step={5}
                unit="mH"
                accentColor="var(--svg-orange)"
                onChange={setL1MilliH}
              />
              <ParamSlider
                label="Capacitancia Rama 2"
                symbol="C_2"
                value={c2MicroF}
                min={20}
                max={260}
                step={5}
                unit="µF"
                accentColor="var(--svg-cyan)"
                onChange={setC2MicroF}
              />
              <div className="sm:col-span-2">
                <ParamSlider
                  label="Resistencia opcional en Rama 2 (0 Ω = rama capacitiva pura)"
                  symbol="R_2"
                  value={r2Ohm}
                  min={0}
                  max={40}
                  step={2}
                  unit="Ω"
                  accentColor="var(--svg-cyan)"
                  onChange={setR2Ohm}
                />
              </div>
            </div>
          </div>

          <StepDeck
            heading="Procedimiento guiado del divisor de corriente"
            steps={steps}
            currentStep={currentStep}
            onStepChange={setCurrentStep}
          />
        </div>
      </div>
    </div>
  );
};
