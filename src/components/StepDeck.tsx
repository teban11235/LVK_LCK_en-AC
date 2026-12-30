import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Eye, RotateCcw } from 'lucide-react';
import { MathText } from './MathText';

export interface TeachingStep {
  title: string;
  formula?: string;
  result: string;
  note: string;
  highlightIds?: string[];
}

interface StepDeckProps {
  heading: string;
  steps: TeachingStep[];
  currentStep: number;
  onStepChange: (step: number) => void;
}

export const StepDeck: React.FC<StepDeckProps> = ({
  heading,
  steps,
  currentStep,
  onStepChange,
}) => {
  const maxIndex = steps.length - 1;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        onStepChange(Math.min(maxIndex, currentStep + 1));
      } else if (e.key === 'ArrowLeft') {
        onStepChange(Math.max(0, currentStep - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentStep, maxIndex, onStepChange]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col flex-1">
      {/* Header bar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            <MathText text={heading} />
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Paso {currentStep + 1} de {steps.length} · Usa flechas ← / → en clase
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onStepChange(Math.max(0, currentStep - 1))}
            disabled={currentStep === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label="Paso anterior"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => onStepChange(Math.min(maxIndex, currentStep + 1))}
            disabled={currentStep === maxIndex}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] dark:bg-blue-600 rounded-lg hover:bg-[#1E40AF] dark:hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Siguiente
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progressive step list */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto flex-1">
        {steps.map((step, idx) => {
          const isRevealed = idx <= currentStep;
          const isCurrent = idx === currentStep;

          return (
            <button
              key={step.title}
              type="button"
              onClick={() => onStepChange(idx)}
              className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer block ${
                isCurrent
                  ? 'bg-[#EFF6FF]/85 dark:bg-blue-950/50'
                  : isRevealed
                    ? 'bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/60'
                    : 'bg-slate-50/50 dark:bg-slate-900/40 opacity-55 hover:opacity-85'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    isCurrent
                      ? 'text-[#1D4ED8] dark:text-blue-400'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {idx + 1}. <MathText text={step.title} />
                </span>
                {!isRevealed && (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                    Clic para revelar
                  </span>
                )}
              </div>

              {isRevealed && (
                <div className="mt-1 space-y-1">
                  {step.formula && (
                    <div className="font-math text-xs text-slate-500 dark:text-slate-400">
                      <MathText text={step.formula} />
                    </div>
                  )}
                  <div className="font-math text-[13px] font-semibold text-slate-900 dark:text-slate-100 break-words">
                    <MathText text={step.result} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <MathText text={step.note} />
                  </p>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer quick actions */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onStepChange(0)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reiniciar pasos
        </button>
        <button
          type="button"
          onClick={() => onStepChange(maxIndex)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:text-[#1E40AF] dark:hover:text-blue-300 transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          Revelar desarrollo completo
        </button>
      </div>
    </div>
  );
};
