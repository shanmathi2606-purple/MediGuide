'use client';

interface StatsCounterProps {
  label: string;
  value: number;
  hint: string;
}

export function StatsCounter({ label, value, hint }: StatsCounterProps) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-sm)]">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--fg-muted)]">{label}</p>
      <p className="mt-3 text-4xl font-semibold text-[var(--fg)]">{value}</p>
      <p className="mt-2 text-sm text-[var(--fg-secondary)]">{hint}</p>
    </div>
  );
}
