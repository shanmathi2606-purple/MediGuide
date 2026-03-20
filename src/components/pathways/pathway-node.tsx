'use client';

import type { NodeProps } from '@xyflow/react';

export function PathwayNodeComponent({ data }: NodeProps) {
  const palette: Record<string, string> = {
    diagnosis: 'from-sky-500 to-cyan-500',
    staging: 'from-violet-500 to-fuchsia-500',
    surgery: 'from-emerald-500 to-teal-500',
    chemotherapy: 'from-amber-500 to-orange-500',
    radiation: 'from-rose-500 to-pink-500',
    palliative: 'from-slate-600 to-slate-800',
    followup: 'from-blue-600 to-indigo-600',
  };

  return (
    <div className={`min-w-56 rounded-3xl bg-gradient-to-br ${palette[String(data.type)] || palette.followup} p-[1px] shadow-lg`}>
      <div className="rounded-[calc(1.5rem-1px)] bg-white/95 px-4 py-4 dark:bg-slate-950/95">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">{String(data.type)}</p>
        <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{String(data.label)}</h3>
        <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{String(data.description)}</p>
      </div>
    </div>
  );
}
