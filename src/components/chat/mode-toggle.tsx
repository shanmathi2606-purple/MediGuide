'use client';

import type { ContentMode } from '@/types';

interface ModeToggleProps {
  mode: ContentMode;
  onChange: (mode: ContentMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
      {(['simplified', 'clinical'] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
            mode === value
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          {value === 'simplified' ? 'Simplified' : 'Clinical'}
        </button>
      ))}
    </div>
  );
}
