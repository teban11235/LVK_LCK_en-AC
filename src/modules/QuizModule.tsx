import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { MathText } from '../components/MathText';

type TopicFilter = 'all' | 'serie' | 'paralelo';

interface SingleOrMultiQuestion {
  id: number;
  topic: Exclude<TopicFilter, 'all'>;
  topicLabel: string;
  kind: 'single' | 'multi';
  prompt: string;
  options: { key: string; text: string }[];
  correctKeys: string[];
  explanation: string;
}

interface MatchQuestion {
  id: number;
  topic: Exclude<TopicFilter, 'all'>;
  topicLabel: string;
  kind: 'match';
  prompt: string;
  leftItems: { key: string; label: string }[];
  rightItems: { key: string; label: string }[];
  correctPairs: Record<string, string>;
  explanation: string;
}

type QuizQuestion = SingleOrMultiQuestion | MatchQuestion;

const QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    topic: 'serie',
    topicLabel: 'LVK y Divisor V',
    kind: 'single',
    prompt:
      'La Ley de Voltaje de Kirchhoff (LVK) en AC establece que la suma algebraica de las magnitudes (valores escalares) de las caídas de voltaje en una malla es igual a la magnitud de la fuente.',
    options: [
      { key: 'a', text: 'Verdadero' },
      { key: 'b', text: 'Falso' },
    ],
    correctKeys: ['b'],
    explanation:
      'Falso. En AC los voltajes son fasores complejos: deben sumarse vectorialmente considerando tanto su magnitud como su ángulo de fase (ΣV_k = 0).',
  },
  {
    id: 2,
    topic: 'serie',
    topicLabel: 'LVK y Divisor V',
    kind: 'single',
    prompt:
      'En un circuito en serie con impedancias Z_1, Z_2 y una fuente de voltaje V_s, ¿cuál es el voltaje sobre Z_2?',
    options: [
      { key: 'a', text: 'V_2 = V_s · Z_2 / (Z_1 + Z_2)' },
      { key: 'b', text: 'V_2 = V_s · Z_1 / (Z_1 + Z_2)' },
      { key: 'c', text: 'V_2 = V_s / (Z_1 + Z_2)' },
      { key: 'd', text: 'V_2 = V_s · (Z_1 + Z_2) / Z_2' },
    ],
    correctKeys: ['a'],
    explanation:
      'La regla divisora de voltaje en AC multiplica la fuente V_s por la razón entre la impedancia de interés (Z_2) y la impedancia total en serie (Z_1 + Z_2).',
  },
  {
    id: 3,
    topic: 'serie',
    topicLabel: 'LVK y Divisor V',
    kind: 'match',
    prompt: 'Relacione cada tipo de configuración con su ley de análisis fundamental.',
    leftItems: [
      { key: 'a', label: 'Circuito en serie' },
      { key: 'b', label: 'Circuito en paralelo' },
      { key: 'c', label: 'Nodo esencial' },
      { key: 'd', label: 'Malla cerrada' },
    ],
    rightItems: [
      { key: '1', label: 'Suma de corrientes (LCK)' },
      { key: '2', label: 'Ley de Corriente de Kirchhoff (LCK)' },
      { key: '3', label: 'Suma de voltajes (LVK)' },
      { key: '4', label: 'Ley de Voltaje de Kirchhoff (LVK)' },
    ],
    correctPairs: { a: '3', b: '1', c: '2', d: '4' },
    explanation:
      'Los circuitos en serie y las mallas cerradas se analizan con LVK (suma fasorial de voltajes); los circuitos en paralelo y nodos esenciales se analizan con LCK (suma fasorial de corrientes).',
  },
  {
    id: 4,
    topic: 'paralelo',
    topicLabel: 'LCK y Divisor I',
    kind: 'single',
    prompt:
      '¿Cuál es la fórmula para hallar la corriente en la rama 1 (I_1) de un divisor con Z_1 y Z_2 en paralelo?',
    options: [
      { key: 'a', text: 'I_1 = I_T · Z_1 / (Z_1 + Z_2)' },
      { key: 'b', text: 'I_1 = I_T / (Z_1 + Z_2)' },
      { key: 'c', text: 'I_1 = I_T · (Z_1 + Z_2) / Z_1' },
      { key: 'd', text: 'I_1 = I_T · Z_2 / (Z_1 + Z_2)' },
    ],
    correctKeys: ['d'],
    explanation:
      'En un divisor de corriente de dos ramas, en el numerador siempre va la impedancia de la rama opuesta (Z_2) dividida entre la suma (Z_1 + Z_2).',
  },
  {
    id: 5,
    topic: 'paralelo',
    topicLabel: 'LCK y Divisor I',
    kind: 'multi',
    prompt:
      'Para aplicar correctamente la LCK en un nodo de un circuito AC, ¿cuáles pasos son necesarios? (Seleccione todas las correctas)',
    options: [
      { key: 'a', text: 'Convertir el circuito a DC equivalente.' },
      { key: 'b', text: 'Ignorar las fuentes dependientes.' },
      { key: 'c', text: 'Transformar las corrientes y fuentes a fasores.' },
      { key: 'd', text: 'Sumar fasorialmente las corrientes entrantes y salientes.' },
    ],
    correctKeys: ['c', 'd'],
    explanation:
      'Para aplicar LCK en AC senoidal estable se deben convertir corrientes y fuentes a fasores y realizar su suma vectorial (en componentes rectangulares) en el nodo.',
  },
  {
    id: 6,
    topic: 'paralelo',
    topicLabel: 'LCK y Divisor I',
    kind: 'single',
    prompt:
      'El divisor de corriente solo se puede aplicar si las corrientes de todas las ramas están perfectamente en fase entre sí.',
    options: [
      { key: 'a', text: 'Verdadero' },
      { key: 'b', text: 'Falso' },
    ],
    correctKeys: ['b'],
    explanation:
      'Falso. En AC las ramas pueden tener impedancias con ángulos distintos (por ejemplo RL en paralelo con C) y el divisor de corriente funciona exactamente igual mediante aritmética compleja.',
  },
  {
    id: 7,
    topic: 'paralelo',
    topicLabel: 'LCK y Divisor I',
    kind: 'single',
    prompt:
      '¿Qué ventaja ofrece el uso de admitancias (Y) al aplicar la LCK en un circuito paralelo?',
    options: [
      { key: 'a', text: 'La admitancia total es la suma directa: Y_T = ΣY_k.' },
      { key: 'b', text: 'Permite eliminar las fuentes del circuito.' },
      { key: 'c', text: 'Convierte el circuito paralelo en serie.' },
      { key: 'd', text: 'Reduce el número de nodos a cero.' },
    ],
    correctKeys: ['a'],
    explanation:
      'En paralelo las admitancias se suman directamente (Y_T = Y_1 + Y_2 + ... + Y_n), generalizando la suma de conductancias de DC y simplificando I = E · Y_T.',
  },
  {
    id: 8,
    topic: 'serie',
    topicLabel: 'LVK y Divisor V',
    kind: 'single',
    prompt:
      'Las leyes de Kirchhoff en AC requieren que todas las fuentes operen a la misma frecuencia para usar álgebra fasorial directa.',
    options: [
      { key: 'a', text: 'Verdadero' },
      { key: 'b', text: 'Falso' },
    ],
    correctKeys: ['a'],
    explanation:
      'Verdadero. Los fasores solo representan señales senoidales que giran a la misma frecuencia angular ω; si hay frecuencias distintas debe aplicarse superposición en el dominio del tiempo.',
  },
  {
    id: 9,
    topic: 'serie',
    topicLabel: 'LVK y Divisor V',
    kind: 'single',
    prompt:
      '¿Qué paso es crucial si un circuito tiene componentes dados en faradios (F) y henrios (H) antes de analizarlo en AC?',
    options: [
      { key: 'a', text: 'Convertirlos a impedancias complejas (Z) usando la frecuencia (ω).' },
      { key: 'b', text: 'Convertirlos a resistencias equivalentes.' },
      { key: 'c', text: 'Ignorar su efecto en AC.' },
      { key: 'd', text: 'Sustituirlos por fuentes ideales.' },
    ],
    correctKeys: ['a'],
    explanation:
      'Antes de aplicar LVK, LCK o divisores en el dominio fasorial, L y C deben transformarse a Z_L = jωL y Z_C = 1/(jωC) empleando ω = 2πf.',
  },
];

interface SavedAnswer {
  selectedKeys?: string[];
  matchPairs?: Record<string, string>;
  checked: boolean;
  isCorrect: boolean;
}

const STORAGE_KEY = 'circuitos_ac_quiz_state_v2';

export const QuizModule: React.FC = () => {
  const [filter, setFilter] = useState<TopicFilter>('all');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, SavedAnswer>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<number, SavedAnswer>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // Ignore storage quota errors
    }
  }, [answers]);

  const filteredQuestions = useMemo(
    () => (filter === 'all' ? QUESTIONS : QUESTIONS.filter((q) => q.topic === filter)),
    [filter]
  );

  const safeIndex = Math.min(index, Math.max(0, filteredQuestions.length - 1));
  const currentQ = filteredQuestions[safeIndex];
  const currentState = answers[currentQ.id] ?? {
    selectedKeys: [],
    matchPairs: {},
    checked: false,
    isCorrect: false,
  };

  const handleFilterChange = (next: TopicFilter) => {
    setFilter(next);
    setIndex(0);
  };

  const toggleOption = (key: string) => {
    if (currentState.checked || currentQ.kind === 'match') return;
    const prev = currentState.selectedKeys ?? [];
    const next =
      currentQ.kind === 'single'
        ? [key]
        : prev.includes(key)
          ? prev.filter((k) => k !== key)
          : [...prev, key];

    setAnswers((all) => ({
      ...all,
      [currentQ.id]: { ...currentState, selectedKeys: next },
    }));
  };

  const setMatchPair = (leftKey: string, rightKey: string) => {
    if (currentState.checked) return;
    const nextPairs = { ...(currentState.matchPairs ?? {}), [leftKey]: rightKey };
    setAnswers((all) => ({
      ...all,
      [currentQ.id]: { ...currentState, matchPairs: nextPairs },
    }));
  };

  const checkAnswer = () => {
    let isCorrect = false;
    if (currentQ.kind === 'match') {
      const pairs = currentState.matchPairs ?? {};
      isCorrect = currentQ.leftItems.every(
        (item) => pairs[item.key] === currentQ.correctPairs[item.key]
      );
    } else {
      const selected = [...(currentState.selectedKeys ?? [])].sort();
      const expected = [...currentQ.correctKeys].sort();
      isCorrect =
        selected.length === expected.length &&
        selected.every((k, i) => k === expected[i]);
    }

    setAnswers((all) => ({
      ...all,
      [currentQ.id]: {
        ...currentState,
        checked: true,
        isCorrect,
      },
    }));
  };

  const canCheck =
    currentQ.kind === 'match'
      ? currentQ.leftItems.every((i) => Boolean(currentState.matchPairs?.[i.key]))
      : (currentState.selectedKeys?.length ?? 0) > 0;

  const resetAll = () => {
    setAnswers({});
    setIndex(0);
  };

  const stats = useMemo(() => {
    const checkedList = QUESTIONS.filter((q) => answers[q.id]?.checked);
    const correctList = checkedList.filter((q) => answers[q.id]?.isCorrect);
    return {
      total: QUESTIONS.length,
      answered: checkedList.length,
      correct: correctList.length,
    };
  }, [answers]);

  return (
    <div className="space-y-4 flex-1 flex flex-col">
      {/* Header + Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Evaluación Interactiva de Consolidación
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Valida la comprensión conceptual en clase con retroalimentación inmediata en preguntas de verdadero/falso, selección múltiple y emparejamiento.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start lg:self-auto">
          {[
            { id: 'all' as TopicFilter, label: `Todas (${QUESTIONS.length})` },
            { id: 'serie' as TopicFilter, label: 'LVK y Divisor V' },
            { id: 'paralelo' as TopicFilter, label: 'LCK y Divisor I' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFilterChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch flex-1">
        {/* Question Area */}
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Pregunta {safeIndex + 1} de {filteredQuestions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQ.topicLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                {currentQ.kind === 'match'
                  ? 'Emparejamiento'
                  : currentQ.kind === 'multi'
                    ? 'Selección múltiple'
                    : 'Opción única'}
              </span>
            </div>

            <div className="font-math text-slate-600 dark:text-slate-300">
              Aciertos globales: {stats.correct}/{stats.answered}
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5 flex-1">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              <MathText text={currentQ.prompt} />
            </h2>

            {currentQ.kind !== 'match' ? (
              <div className="space-y-2.5">
                {currentQ.options.map((opt) => {
                  const isSelected = currentState.selectedKeys?.includes(opt.key) ?? false;
                  const isExpected = currentQ.correctKeys.includes(opt.key);

                  let stateStyle =
                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600 text-slate-800 dark:text-slate-200';
                  if (currentState.checked) {
                    if (isExpected) {
                      stateStyle =
                        'border-[#047857] dark:border-emerald-500 bg-[#ECFDF5] dark:bg-emerald-950/50 text-[#065F46] dark:text-emerald-200';
                    } else if (isSelected && !isExpected) {
                      stateStyle =
                        'border-[#BE123C] dark:border-rose-500 bg-[#FFF1F2] dark:bg-rose-950/50 text-[#9F1239] dark:text-rose-200';
                    } else {
                      stateStyle =
                        'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-500 dark:text-slate-500';
                    }
                  } else if (isSelected) {
                    stateStyle =
                      'border-[#1D4ED8] dark:border-blue-500 bg-[#EFF6FF] dark:bg-blue-950/50 text-[#1E3A8A] dark:text-blue-200';
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => toggleOption(opt.key)}
                      disabled={currentState.checked}
                      className={`w-full text-left px-4 py-3 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${stateStyle}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-math text-xs font-bold uppercase mt-0.5 shrink-0">
                          {opt.key}.
                        </span>
                        <span className="text-sm font-medium">
                          <MathText text={opt.text} />
                        </span>
                      </div>
                      {currentState.checked && isExpected && (
                        <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" />
                      )}
                      {currentState.checked && isSelected && !isExpected && (
                        <XCircle className="w-4 h-4 text-[#BE123C] dark:text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {currentQ.leftItems.map((left) => {
                  const chosenRight = currentState.matchPairs?.[left.key] ?? '';
                  const expectedRight = currentQ.correctPairs[left.key];
                  const rowCorrect = currentState.checked && chosenRight === expectedRight;
                  const rowWrong = currentState.checked && chosenRight !== expectedRight;

                  return (
                    <div
                      key={left.key}
                      className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        rowCorrect
                          ? 'border-[#047857] dark:border-emerald-500 bg-[#ECFDF5] dark:bg-emerald-950/40'
                          : rowWrong
                            ? 'border-[#BE123C] dark:border-rose-500 bg-[#FFF1F2] dark:bg-rose-950/40'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <span className="font-math text-xs text-slate-500 dark:text-slate-400 mr-2 uppercase">
                          {left.key}.
                        </span>
                        {left.label}
                      </div>

                      <select
                        value={chosenRight}
                        disabled={currentState.checked}
                        onChange={(e) => setMatchPair(left.key, e.target.value)}
                        className="text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-slate-800 dark:text-slate-100 sm:max-w-[360px] w-full focus:outline-none focus:border-[#1D4ED8] dark:focus:border-blue-400"
                        aria-label={`Relación para ${left.label}`}
                      >
                        <option value="">Selecciona la definición...</option>
                        {currentQ.rightItems.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.key}. {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Instant Feedback Panel */}
            {currentState.checked && (
              <div
                className={`p-4 rounded-lg border text-sm space-y-1 ${
                  currentState.isCorrect
                    ? 'bg-[#ECFDF5] dark:bg-emerald-950/50 border-[#A7F3D0] dark:border-emerald-800 text-[#065F46] dark:text-emerald-200'
                    : 'bg-[#FFF1F2] dark:bg-rose-950/50 border-[#FECDD3] dark:border-rose-800 text-[#9F1239] dark:text-rose-200'
                }`}
              >
                <div className="font-semibold flex items-center gap-2">
                  {currentState.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Respuesta correcta</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Revisa el fundamento conceptual</span>
                    </>
                  )}
                </div>
                <p className="text-xs leading-relaxed opacity-95">
                  <MathText text={currentQ.explanation} />
                </p>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                disabled={safeIndex === 0}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Anterior
              </button>
              <button
                type="button"
                onClick={() =>
                  setIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))
                }
                disabled={safeIndex === filteredQuestions.length - 1}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                Siguiente
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {!currentState.checked ? (
              <button
                type="button"
                onClick={checkAnswer}
                disabled={!canCheck}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] dark:bg-blue-600 rounded-lg hover:bg-[#1E40AF] dark:hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                Comprobar respuesta
              </button>
            ) : (
              safeIndex < filteredQuestions.length - 1 && (
                <button
                  type="button"
                  onClick={() => setIndex((i) => i + 1)}
                  className="px-4 py-2 text-xs font-semibold text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Continuar a la siguiente
                </button>
              )
            )}
          </div>
        </div>

        {/* Right Overview Matrix */}
        <div className="xl:col-span-4 flex flex-col">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4 flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Mapa de preguntas
              </h3>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {filteredQuestions.map((q, idx) => {
                const st = answers[q.id];
                const isActive = idx === safeIndex;
                let btnClass =
                  'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500';
                if (st?.checked) {
                  btnClass = st.isCorrect
                    ? 'bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border-[#A7F3D0] dark:border-emerald-700'
                    : 'bg-[#FFF1F2] dark:bg-rose-950/60 text-[#BE123C] dark:text-rose-300 border-[#FECDD3] dark:border-rose-700';
                }
                if (isActive) {
                  btnClass += ' ring-2 ring-[#1D4ED8] dark:ring-blue-400 ring-offset-1 dark:ring-offset-slate-900 font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setIndex(idx)}
                    className={`h-10 rounded-lg border font-math text-xs transition-all cursor-pointer ${btnClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Respondidas</span>
                <span className="font-math font-semibold text-slate-900 dark:text-slate-100">
                  {stats.answered} / {stats.total}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Correctas</span>
                <span className="font-math font-semibold text-[#047857] dark:text-emerald-400">
                  {stats.correct}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Precisión actual</span>
                <span className="font-math font-semibold text-slate-900 dark:text-slate-100">
                  {stats.answered > 0
                    ? `${Math.round((stats.correct / stats.answered) * 100)}%`
                    : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
