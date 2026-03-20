'use client';

const SOURCES = [
  'NCCN Guidelines',
  'ESMO Guidelines',
  'Japanese Gastric Cancer Treatment Guidelines',
  'WHO/IARC Publications',
  'AJCC/TNM Staging Manual',
];

interface SourceSelectorProps {
  label: string;
  value: string;
  exclude?: string;
  onChange: (value: string) => void;
}

export function SourceSelector({ label, value, exclude, onChange }: SourceSelectorProps) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
      >
        {SOURCES.filter((source) => source !== exclude).map((source) => (
          <option key={source} value={source}>
            {source}
          </option>
        ))}
      </select>
    </label>
  );
}
