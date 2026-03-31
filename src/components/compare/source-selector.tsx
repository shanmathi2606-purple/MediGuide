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
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.25em] text-[var(--fg-secondary)]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--fg)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)] focus:ring-opacity-40"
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
