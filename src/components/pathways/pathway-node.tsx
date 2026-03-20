'use client';

import type { NodeProps } from '@xyflow/react';

export function PathwayNodeComponent({ data }: NodeProps) {
  const palette: Record<string, string> = {
    diagnosis: 'from-stone-400 to-stone-500',
    staging: 'from-amber-400 to-amber-500',
    surgery: 'from-emerald-500 to-teal-500',
    chemotherapy: 'from-orange-400 to-amber-500',
    radiation: 'from-rose-400 to-rose-500',
    palliative: 'from-stone-500 to-stone-600',
    followup: 'from-amber-600 to-orange-600',
  };

  return (
    <div className={`min-w-56 rounded-3xl bg-gradient-to-br ${palette[String(data.type)] || palette.followup} p-[1px] shadow-lg`}>
      <div className="rounded-[calc(1.5rem-1px)] bg-[var(--bg-card)] px-4 py-4">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--fg-muted)]">{String(data.type)}</p>
        <h3 className="mt-2 text-sm font-semibold text-[var(--fg)]">{String(data.label)}</h3>
        <p className="mt-2 text-xs leading-5 text-[var(--fg-secondary)]">{String(data.description)}</p>
      </div>
    </div>
  );
}
