'use client';

const SOURCES: Array<{ label: string; value: string }> = [
  { label: 'NCCN Guidelines', value: 'NCCN Gastric Cancer Guidelines' },
  { label: 'ESMO Guidelines', value: 'ESMO Gastric Cancer Guidelines' },
  { label: 'Japanese Gastric Cancer Treatment Guidelines', value: 'Japanese Gastric Cancer Treatment Guidelines' },
  { label: 'WHO/IARC Publications', value: 'WHO Classification of Tumours: Digestive System' },
  { label: 'AJCC/TNM Staging Manual', value: 'AJCC Cancer Staging Manual, 8th Edition' },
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
        className="ui-control w-full px-4 py-3 text-sm"
      >
        {SOURCES.filter((source) => source.value !== exclude).map((source) => (
          <option key={source.value} value={source.value}>
            {source.label}
          </option>
        ))}
      </select>
    </label>
  );
}
