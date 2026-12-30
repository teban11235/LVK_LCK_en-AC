import React from 'react';
import { MathText } from './MathText';

interface ParamSliderProps {
  label: string;
  symbol?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  accentColor?: string;
  onChange: (value: number) => void;
}

export const ParamSlider: React.FC<ParamSliderProps> = ({
  label,
  symbol,
  value,
  min,
  max,
  step = 1,
  unit,
  accentColor = 'var(--svg-blue)',
  onChange,
}) => {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300">
          <MathText text={label} />
          {symbol && (
            <span className="font-math font-semibold ml-1" style={{ color: accentColor }}>
              (<MathText text={symbol} />)
            </span>
          )}
        </span>
        <span className="font-math font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full eng-slider"
        aria-label={`${label} en ${unit}`}
      />
    </div>
  );
};
