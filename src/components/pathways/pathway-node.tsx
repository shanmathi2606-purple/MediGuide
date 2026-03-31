'use client';

import type { NodeProps } from '@xyflow/react';

export function PathwayNodeComponent({ data }: NodeProps) {
  const palette: Record<string, string> = {
    diagnosis: 'from-slate-400 to-slate-500',
    staging: 'from-cyan-400 to-cyan-500',
    surgery: 'from-emerald-400 to-teal-500',
    chemotherapy: 'from-violet-400 to-purple-500',
    radiation: 'from-amber-400 to-orange-500',
    palliative: 'from-slate-500 to-slate-600',
    followup: 'from-cyan-600 to-blue-600',
  };

  const strategyMatch = Boolean(data.strategyMatch);

  return (
    <div
      className={`min-w-56 rounded-3xl bg-gradient-to-br ${palette[String(data.type)] || palette.followup} p-[1px] shadow-lg ${
        strategyMatch ? 'shadow-[0_0_30px_rgba(0,212,255,0.22)]' : ''
      }`}
    >
      <div
        className={`rounded-[calc(1.5rem-1px)] bg-[var(--bg-card)] px-4 py-4 ${
          strategyMatch ? 'ring-1 ring-[var(--accent)]/40' : ''
        }`}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--fg-muted)]">{String(data.type)}</p>
        <h3 className="mt-2 text-sm font-semibold text-[var(--fg)]">{String(data.label)}</h3>
        <p className="mt-2 text-xs leading-5 text-[var(--fg-secondary)]">{String(data.description)}</p>
        {strategyMatch ? (
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">
            Strategy match
          </p>
        ) : null}
      </div>
    </div>
  );
}
