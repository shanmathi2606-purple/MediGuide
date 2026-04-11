'use client';

import type { ContentMode } from '@/types';

interface ModeToggleProps {
  mode: ContentMode;
  onChange: (mode: ContentMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div
      className="inline-flex rounded-lg border border-[var(--border)] p-1"
      style={{ background: 'var(--bg-secondary)' }}
    >
      {(['simplified', 'clinical'] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
            mode === value
              ? 'text-[var(--accent-strong)] shadow-[0_0_10px_var(--accent-glow)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-secondary)]'
          }`}
          style={
            mode === value
              ? {
                  background: 'var(--accent-soft)',
                  border: '1px solid color-mix(in srgb, var(--accent) 35%, transparent)',
                }
              : { border: '1px solid transparent' }
          }
        >
          {value === 'simplified' ? 'Simplified' : 'Clinical'}
        </button>
      ))}
    </div>
  );
}
