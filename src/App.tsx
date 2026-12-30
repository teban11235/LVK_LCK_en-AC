import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { LvkSeriesModule } from './modules/LvkSeriesModule';
import { VoltageDividerModule } from './modules/VoltageDividerModule';
import { LckParallelModule } from './modules/LckParallelModule';
import { CurrentDividerModule } from './modules/CurrentDividerModule';
import { QuizModule } from './modules/QuizModule';

type ActiveModule = 'lvk' | 'vdiv' | 'lck' | 'idiv' | 'quiz';

const NAV_ITEMS: { id: Exclude<ActiveModule, 'quiz'>; label: string }[] = [
  { id: 'lvk', label: 'LVK Serie' },
  { id: 'vdiv', label: 'Divisor V' },
  { id: 'lck', label: 'LCK Paralelo' },
  { id: 'idiv', label: 'Divisor I' },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('lvk');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('circuitos_ac_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('circuitos_ac_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8, full-width edge-to-edge */}
      <header className="sticky top-0 z-30 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
        <div className="w-full px-3 sm:px-5 lg:px-6 h-13 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveModule('lvk')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Circuitos AC
          </button>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
            aria-label="Módulos del curso"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModule(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-[#1D4ED8] dark:text-blue-400 border-[#1D4ED8] dark:border-blue-400 font-semibold'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveModule(activeModule === 'quiz' ? 'lvk' : 'quiz')
              }
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'quiz'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
                  : 'bg-[#1D4ED8] dark:bg-blue-600 text-white hover:bg-[#1E40AF] dark:hover:bg-blue-500'
              }`}
            >
              {activeModule === 'quiz' ? 'Volver a pizarra' : 'Evaluación'}
            </button>
          </div>
        </div>
      </header>

      {/* Course Attribution & Light/Dark Theme Toggle Toolbar */}
      <div className="w-full bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800">
        <div className="w-full px-3 sm:px-5 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">Circuitos Eléctricos</span>
            <span aria-hidden="true">·</span>
            <span>
              Docente: <strong className="font-semibold text-slate-800 dark:text-slate-200">Esteban Briceño Sánchez</strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">Redes y Analítica de Datos</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile module selector */}
            <select
              value={activeModule}
              onChange={(e) => setActiveModule(e.target.value as ActiveModule)}
              className="md:hidden text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-800 dark:text-slate-100"
              aria-label="Seleccionar módulo"
            >
              {NAV_ITEMS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
              <option value="quiz">Evaluación</option>
            </select>

            {/* Light / Dark Mode Switch */}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {darkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Modo claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span>Modo oscuro</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Stage: Full-width, compact vertical margins */}
      <main className="flex-1 w-full px-3 sm:px-5 lg:px-6 py-3 sm:py-4 flex flex-col">
        {activeModule === 'lvk' && <LvkSeriesModule />}
        {activeModule === 'vdiv' && <VoltageDividerModule />}
        {activeModule === 'lck' && <LckParallelModule />}
        {activeModule === 'idiv' && <CurrentDividerModule />}
        {activeModule === 'quiz' && <QuizModule />}
      </main>

      {/* Quiet Compact Footer */}
      <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto">
        <div className="w-full px-3 sm:px-5 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div>
            Circuitos Eléctricos · Docente:{' '}
            <span className="font-medium text-slate-700 dark:text-slate-200">Esteban Briceño Sánchez</span>
          </div>
          <div>Recurso interactivo de análisis fasorial en corriente alterna</div>
        </div>
      </footer>
    </div>
  );
}
