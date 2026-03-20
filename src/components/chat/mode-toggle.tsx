'use client';

import type { ContentMode } from '@/types';

interface ModeToggleProps {
  mode: ContentMode;
  onChange: (mode: ContentMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="inline-flex rounded-lg bg-[var(--bg-secondary)] p-1">
      {(['simplified', 'clinical'] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            mode === value
              ? 'bg-[var(--bg-card)] text-[var(--fg)] shadow-[var(--shadow-xs)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-secondary)]'
          }`}
        >
          {value === 'simplified' ? 'Simplified' : 'Clinical'}
        </button>
      ))}
    </div>
  );
}
