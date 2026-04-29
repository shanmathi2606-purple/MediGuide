'use client';

import { SPECIALTY_OPTIONS, getSpecialtyLabel, normalizeSpecialty } from '@/lib/specialties';
import type { Specialty } from '@/types';

interface SpecialtySelectorProps {
  value: Specialty;
  onChange: (value: Specialty) => void;
  label?: string;
  className?: string;
  compact?: boolean;
}

export function SpecialtySelector({
  value,
  onChange,
  label = 'Specialty',
  className,
  compact = false,
}: SpecialtySelectorProps) {
  return (
    <label className={className ?? 'block'}>
      {!compact ? (
        <span className="mb-2 block text-xs font-medium uppercase tracking-[0.25em] text-[var(--fg-secondary)]">
          {label}
        </span>
      ) : null}
      <select
        value={normalizeSpecialty(value)}
        onChange={(event) => onChange(normalizeSpecialty(event.target.value))}
        className={compact ? 'ui-control w-full px-3 py-2 text-xs' : 'ui-control w-full px-4 py-3 text-sm'}
        aria-label={label}
      >
        {SPECIALTY_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {getSpecialtyLabel(option.value)}
          </option>
        ))}
      </select>
    </label>
  );
}
