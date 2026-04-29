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
  const stepIndex = Number(data.stepIndex ?? 0);

  return (
    <div
      className={`w-[330px] max-w-[330px] rounded-3xl bg-gradient-to-br ${palette[String(data.type)] || palette.followup} p-[1px] shadow-lg ${
        strategyMatch ? 'shadow-[0_0_30px_rgba(0,212,255,0.22)]' : ''
      }`}
    >
      <div
        className={`rounded-[calc(1.5rem-1px)] bg-[var(--bg-card)] px-4 py-4 ${
          strategyMatch ? 'ring-1 ring-[var(--accent)]/40' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--fg-muted)]">{String(data.type)}</p>
          {stepIndex > 0 ? (
            <span className="rounded-full border border-[var(--border)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-secondary)]">
              Step {stepIndex}
            </span>
          ) : null}
        </div>
        <h3 className="mt-2 text-sm font-semibold text-[var(--fg)] text-wrap-anywhere">{String(data.label)}</h3>
        <p className="mt-2 text-xs leading-5 text-[var(--fg-secondary)] text-wrap-anywhere">{String(data.description)}</p>
        {strategyMatch ? (
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">
            Strategy match
          </p>
        ) : null}
      </div>
    </div>
  );
}
