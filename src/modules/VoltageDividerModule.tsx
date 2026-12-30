import React, { useMemo, useState } from 'react';
import {
  add,
  div,
  fmtNum,
  fmtPolar,
  fmtRect,
  mul,
  solveSeriesRlc,
} from '../utils/complex';
import { PhasorCanvas, PhasorVector } from '../components/PhasorCanvas';
import { StepDeck, TeachingStep } from '../components/StepDeck';
import { ParamSlider } from '../components/ParamSlider';
import { MathText, renderSvgMath } from '../components/MathText';

type TargetBlock = 'R' | 'L' | 'C' | 'LC' | 'RL';

const TARGET_OPTIONS: { id: TargetBlock; label: string; desc: string; color: string }[] = [
  { id: 'R', label: 'Z_R (Resistencia)', desc: 'Caída sobre el resistor R', color: 'var(--svg-green)' },
  { id: 'L', label: 'Z_L (Inductor)', desc: 'Caída sobre la reactancia inductiva', color: 'var(--svg-orange)' },
  { id: 'C', label: 'Z_C (Capacitor)', desc: 'Caída sobre la reactancia capacitiva', color: 'var(--svg-cyan)' },
  {
    id: 'LC',
    label: 'Bloque L + C (Nodo V_1)',
    desc: 'Voltaje del nodo entre R y L respecto a tierra',
    color: 'var(--svg-blue)',
  },
  {
    id: 'RL',
    label: 'Bloque R + L',
    desc: 'Caída conjunta sobre la rama R + L',
    color: 'var(--svg-violet)',
  },
];

export const VoltageDividerModule: React.FC = () => {
  const [vsMag, setVsMag] = useState(100);
  const [freqHz, setFreqHz] = useState(60);
  const [rOhm, setROhm] = useState(15);
  const [lMilliH, setLMilliH] = useState(80);
  const [cMicroF, setCMicroF] = useState(120);
  const [target, setTarget] = useState<TargetBlock>('LC');
  const [currentStep, setCurrentStep] = useState(0);

  const sol = useMemo(
    () =>
      solveSeriesRlc({
        vsMag,
        vsAngle: 0,
        freqHz,
        rOhm,
        lMilliH,
        cMicroF,
      }),
    [vsMag, freqHz, rOhm, lMilliH, cMicroF]
  );

  const selectedMeta = TARGET_OPTIONS.find((t) => t.id === target) ?? TARGET_OPTIONS[3];

  const { Zx, Vx, ZxFormula, VxLabel } = useMemo(() => {
    switch (target) {
      case 'R':
        return { Zx: sol.ZR, Vx: sol.VR, ZxFormula: 'Z_R = R', VxLabel: 'V_R' };
      case 'L':
        return { Zx: sol.ZL, Vx: sol.VL, ZxFormula: 'Z_L = jX_L', VxLabel: 'V_L' };
      case 'C':
        return { Zx: sol.ZC, Vx: sol.VC, ZxFormula: 'Z_C = −jX_C', VxLabel: 'V_C' };
      case 'RL': {
        const z = add(sol.ZR, sol.ZL);
        return {
          Zx: z,
          Vx: mul(sol.Vs, div(z, sol.ZT)),
          ZxFormula: 'Z_{R+L} = Z_R + Z_L',
          VxLabel: 'V_{R+L}',
        };
      }
      case 'LC':
      default: {
        const z = add(sol.ZL, sol.ZC);
        return {
          Zx: z,
          Vx: mul(sol.Vs, div(z, sol.ZT)),
          ZxFormula: 'Z_{L+C} = Z_L + Z_C = j(X_L − X_C)',
          VxLabel: 'V_1',
        };
      }
    }
  }, [target, sol]);

  const ratio = useMemo(() => div(Zx, sol.ZT), [Zx, sol.ZT]);

  const steps: TeachingStep[] = useMemo(
    () => [
      {
        title: 'Confirmar que todos los elementos están en serie',
        formula: 'Misma corriente I por R, L y C',
        result: 'Red en serie válida para regla divisora',
        note: 'El divisor de voltaje evita calcular la corriente total cuando solo se busca la tensión en una impedancia o bloque.',
        highlightIds: ['Vs', 'Vx'],
      },
      {
        title: 'Expresar cada elemento como impedancia compleja',
        formula: 'Z_R = R,   Z_L = jX_L,   Z_C = −jX_C',
        result: `Z_R = ${fmtNum(sol.ZR.re, 1)} Ω · Z_L = +j${fmtNum(sol.ZL.im, 1)} Ω · Z_C = −j${fmtNum(Math.abs(sol.ZC.im), 1)} Ω`,
        note: `Calculadas a f = ${freqHz} Hz (ω = ${fmtNum(sol.omega, 1)} rad/s).`,
        highlightIds: ['VR', 'VL', 'VC'],
      },
      {
        title: 'Sumar todas las impedancias de la serie (Z_T)',
        formula: 'Z_T = Z_R + Z_L + Z_C',
        result: `Z_T = ${fmtRect(sol.ZT, 2, 'Ω')} = ${fmtPolar(sol.ZT, 2, 'Ω')}`,
        note: 'Convertir Z_T a forma polar agiliza enormemente la división del paso siguiente.',
        highlightIds: ['Vs'],
      },
      {
        title: `Seleccionar la impedancia objetivo (${selectedMeta.label})`,
        formula: ZxFormula,
        result: `Z_x = ${fmtRect(Zx, 2, 'Ω')} = ${fmtPolar(Zx, 2, 'Ω')}`,
        note:
          target === 'LC'
            ? 'V_1 es el voltaje del nodo entre R y L medido respecto a tierra, equivalente a la caída sobre el bloque (L + C).'
            : 'Puedes hacer clic directamente en cualquier elemento o bloque del circuito para cambiar Z_x.',
        highlightIds: ['Vx'],
      },
      {
        title: 'Aplicar la regla divisora en forma polar',
        formula: `${VxLabel} = E · (Z_x / Z_T)`,
        result: `${VxLabel} = (${fmtPolar(sol.Vs, 1, 'V')}) · (${fmtPolar(ratio, 3)}) = ${fmtPolar(Vx, 2, 'V')}`,
        note: 'En polar, las magnitudes se dividen y los ángulos se restan: |Z_x|/|Z_T| ∠ (θ_x − θ_T).',
        highlightIds: ['Vs', 'Vx'],
      },
      {
        title: 'Verificación fasorial en forma rectangular',
        formula: 'E = V_R + V_L + V_C',
        result: `(${fmtRect(sol.VR, 1)}) + (${fmtRect(sol.VL, 1)}) + (${fmtRect(sol.VC, 1)}) = ${fmtRect(sol.VSum, 1, 'V')}`,
        note:
          target === 'LC'
            ? `También se cumple V_R + V_1 = (${fmtRect(sol.VR, 1)}) + (${fmtRect(Vx, 1)}) = ${fmtRect(add(sol.VR, Vx), 1, 'V')}.`
            : 'La suma en componentes rectangulares confirma el resultado sin margen de error.',
        highlightIds: ['Vs', 'VR', 'VL', 'VC', 'Vx'],
      },
    ],
    [sol, freqHz, selectedMeta, ZxFormula, Zx, VxLabel, ratio, Vx, target]
  );

  const phasorVectors: PhasorVector[] = useMemo(() => {
    const base: PhasorVector[] = [
      { id: 'VR', label: 'V_R', value: sol.VR, color: 'var(--svg-green)', unit: 'V', isPolygonPart: true },
      { id: 'VL', label: 'V_L', value: sol.VL, color: 'var(--svg-orange)', unit: 'V', isPolygonPart: true },
      { id: 'VC', label: 'V_C', value: sol.VC, color: 'var(--svg-cyan)', unit: 'V', isPolygonPart: true },
      { id: 'Vs', label: 'E (V_s)', value: sol.Vs, color: 'var(--svg-blue)', unit: 'V', isResultant: true },
    ];
    if (target === 'LC' || target === 'RL') {
      base.push({
        id: 'Vx',
        label: VxLabel,
        value: Vx,
        color: selectedMeta.color,
        unit: 'V',
        dashed: true,
      });
    }
    return base;
  }, [sol, target, VxLabel, Vx, selectedMeta.color]);

  const isSelected = (part: 'R' | 'L' | 'C') => {
    if (target === part) return true;
    if (target === 'LC' && (part === 'L' || part === 'C')) return true;
    if (target === 'RL' && (part === 'R' || part === 'L')) return true;
    return false;
  };

  return (
    <div className="space-y-4 flex-1 flex flex-col">
      {/* Header & Target Block Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Divisor de Voltaje en AC
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Calcula directamente la tensión fasorial sobre cualquier impedancia o bloque en serie usando{' '}
            <MathText text="V_x = E · (Z_x / Z_T)" className="font-math font-semibold text-slate-800 dark:text-slate-200" />, sin hallar previamente la corriente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {TARGET_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTarget(opt.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                target === opt.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MathText text={opt.label} />
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch flex-1">
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Haz clic sobre un elemento o bloque para medir su tensión
              </h2>
              <span className="font-math text-xs font-semibold" style={{ color: selectedMeta.color }}>
                <MathText text={`${VxLabel} = ${fmtPolar(Vx, 2, 'V')}`} />
              </span>
            </div>

            <div className="bg-whiteboard-grid p-2.5">
              <svg
                viewBox="0 0 760 305"
                className="w-full h-auto max-h-[305px] 2xl:max-h-[345px] block"
                role="img"
                aria-label="Circuito interactivo de divisor de voltaje en AC"
              >
                {/* Conductors */}
                <path
                  d="M 140 132 L 140 76 L 235 76 M 335 76 L 445 76 M 545 76 L 642 76 L 642 124 M 642 206 L 642 256 L 140 256 L 140 190"
                  fill="none"
                  stroke="var(--svg-wire)"
                  strokeWidth={2.2}
                />

                {/* Highlight dashed enclosure for grouped blocks */}
                {target === 'LC' && (
                  <g>
                    <rect
                      x="426"
                      y="38"
                      width="278"
                      height="198"
                      rx="12"
                      fill="var(--svg-blue-bg)"
                      fillOpacity="0.5"
                      stroke="var(--svg-blue)"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                    <text x="565" y="226" textAnchor="middle" className="font-math text-[11.5px] font-bold" fill="var(--svg-blue)">
                      {renderSvgMath(`Bloque Z_x = Z_L + Z_C = ${fmtRect(Zx, 1, 'Ω')}`)}
                    </text>
                  </g>
                )}

                {target === 'RL' && (
                  <g>
                    <rect
                      x="218"
                      y="40"
                      width="344"
                      height="88"
                      rx="12"
                      fill="var(--svg-violet-bg)"
                      fillOpacity="0.55"
                      stroke="var(--svg-violet)"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                    <text x="390" y="119" textAnchor="middle" className="font-math text-[11.5px] font-bold" fill="var(--svg-violet)">
                      {renderSvgMath(`Bloque Z_x = Z_R + Z_L = ${fmtRect(Zx, 1, 'Ω')}`)}
                    </text>
                  </g>
                )}

                {/* Node V1 marker cleanly positioned above top rail */}
                <circle
                  cx="390"
                  cy="76"
                  r={target === 'LC' ? 6 : 4.5}
                  fill={target === 'LC' ? 'var(--svg-blue)' : 'var(--svg-muted)'}
                />
                <text
                  x="390"
                  y="28"
                  textAnchor="middle"
                  className="font-math text-[12px] font-bold"
                  fill={target === 'LC' ? 'var(--svg-blue)' : 'var(--svg-muted)'}
                >
                  {renderSvgMath('Nodo V_1')}
                </text>

                {/* AC Source E with value neatly on the LEFT (zero collision with interior formula box) */}
                <g>
                  <circle cx="140" cy="161" r="28" fill="var(--svg-blue-bg)" stroke="var(--svg-blue)" strokeWidth={2.2} />
                  <path d="M 125 161 Q 132.5 147, 140 161 T 155 161" fill="none" stroke="var(--svg-blue)" strokeWidth={2.2} />
                  <text x="103" y="135" className="font-math text-[14px] font-bold" fill="var(--svg-blue)">+</text>
                  <text x="104" y="196" className="font-math text-[14px] font-bold" fill="var(--svg-blue)">−</text>
                  <text x="96" y="157" textAnchor="end" className="font-math text-[13px] font-bold" fill="var(--svg-blue)">
                    E
                  </text>
                  <text x="96" y="174" textAnchor="end" className="font-math text-[11px] font-medium" fill="var(--svg-text)">
                    {fmtPolar(sol.Vs, 0, 'V')}
                  </text>
                </g>

                {/* Ground */}
                <g stroke="var(--svg-wire)" strokeWidth={2}>
                  <line x1="140" y1="256" x2="140" y2="274" />
                  <line x1="125" y1="274" x2="155" y2="274" />
                  <line x1="130" y1="280" x2="150" y2="280" />
                  <line x1="135" y1="286" x2="145" y2="286" />
                </g>

                {/* Clickable ZR */}
                <g
                  onClick={() => setTarget('R')}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setTarget('R')}
                >
                  <rect
                    x="235"
                    y="54"
                    width="100"
                    height="44"
                    rx="7"
                    fill={isSelected('R') ? 'var(--svg-green-sel)' : 'var(--svg-green-bg)'}
                    stroke="var(--svg-green)"
                    strokeWidth={isSelected('R') ? 3 : 1.6}
                  />
                  <text x="285" y="73" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-green)">
                    {renderSvgMath('Z_R')}
                  </text>
                  <text x="285" y="89" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-green-sub)">
                    {fmtNum(sol.ZR.re, 1)} Ω
                  </text>
                </g>

                {/* Clickable ZL */}
                <g
                  onClick={() => setTarget('L')}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setTarget('L')}
                >
                  <rect
                    x="445"
                    y="54"
                    width="100"
                    height="44"
                    rx="7"
                    fill={isSelected('L') ? 'var(--svg-orange-sel)' : 'var(--svg-orange-bg)'}
                    stroke="var(--svg-orange)"
                    strokeWidth={isSelected('L') ? 3 : 1.6}
                  />
                  <text x="495" y="73" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-orange)">
                    {renderSvgMath('Z_L')}
                  </text>
                  <text x="495" y="89" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-orange-sub)">
                    +j{fmtNum(sol.ZL.im, 1)} Ω
                  </text>
                </g>

                {/* Clickable ZC */}
                <g
                  onClick={() => setTarget('C')}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setTarget('C')}
                >
                  <rect
                    x="602"
                    y="124"
                    width="80"
                    height="82"
                    rx="7"
                    fill={isSelected('C') ? 'var(--svg-cyan-sel)' : 'var(--svg-cyan-bg)'}
                    stroke="var(--svg-cyan)"
                    strokeWidth={isSelected('C') ? 3 : 1.6}
                  />
                  <text x="642" y="160" textAnchor="middle" className="font-math text-[13px] font-bold" fill="var(--svg-cyan)">
                    {renderSvgMath('Z_C')}
                  </text>
                  <text x="642" y="177" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-cyan-sub)">
                    −j{fmtNum(Math.abs(sol.ZC.im), 1)} Ω
                  </text>
                </g>

                {/* Live formula box cleanly centered in open left-center interior */}
                <g>
                  <rect
                    x="192"
                    y="150"
                    width="212"
                    height="72"
                    rx="8"
                    fill="var(--svg-box-bg)"
                    stroke={selectedMeta.color}
                    strokeWidth={1.8}
                  />
                  <text x="298" y="172" textAnchor="middle" className="font-math text-[11px]" fill="var(--svg-muted)">
                    {renderSvgMath(`${VxLabel} = E · (Z_x / Z_T)`)}
                  </text>
                  <text
                    x="298"
                    y="195"
                    textAnchor="middle"
                    className="font-math text-[14px] font-bold"
                    fill={selectedMeta.color}
                  >
                    {fmtPolar(Vx, 2, 'V')}
                  </text>
                  <text x="298" y="212" textAnchor="middle" className="font-math text-[10.5px]" fill="var(--svg-muted)">
                    Rect: {fmtRect(Vx, 1, 'V')}
                  </text>
                </g>
              </svg>
            </div>

            {/* Direct Polar Ratio Bar */}
            <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">
                  <MathText text="Impedancia elegida (Z_x)" />
                </span>
                <span className="font-math font-semibold text-slate-900 dark:text-slate-100">
                  {fmtPolar(Zx, 2, 'Ω')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">
                  <MathText text="Fracción polar (Z_x / Z_T)" />
                </span>
                <span className="font-math font-semibold text-slate-900 dark:text-slate-100">
                  {fmtPolar(ratio, 3)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">
                  <MathText text={`Voltaje obtenido (${VxLabel})`} />
                </span>
                <span className="font-math font-semibold" style={{ color: selectedMeta.color }}>
                  {fmtPolar(Vx, 2, 'V')}
                </span>
              </div>
            </div>
          </div>

          <PhasorCanvas
            title="Diagrama fasorial del divisor de voltaje"
            subtitle={`Visualización de ${VxLabel} junto a las caídas individuales V_R, V_L, V_C y la fuente E`}
            vectors={phasorVectors}
            allowPolygon={true}
            polygonLabel="Polígono E = ΣV"
            highlightedIds={steps[currentStep]?.highlightIds ?? []}
            freqHz={freqHz}
          />
        </div>

        {/* RIGHT PANEL */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Parámetros del divisor
              </h2>
              <span className="font-math text-xs text-slate-500 dark:text-slate-400">
                <MathText text={`Z_T = ${fmtPolar(sol.ZT, 1, 'Ω')}`} />
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <ParamSlider
                label="Fuente E"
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
                max={220}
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
                max={280}
                step={5}
                unit="µF"
                accentColor="var(--svg-cyan)"
                onChange={setCMicroF}
              />
            </div>
          </div>

          <StepDeck
            heading="Procedimiento paso a paso del divisor"
            steps={steps}
            currentStep={currentStep}
            onStepChange={setCurrentStep}
          />
        </div>
      </div>
    </div>
  );
};
