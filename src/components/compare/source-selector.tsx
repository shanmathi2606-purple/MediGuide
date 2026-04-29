'use client';

import { useMemo } from 'react';
import type { SpecialtySourceOption } from '@/lib/specialties';
import { SearchableSelect } from './searchable-select';

interface SourceSelectorProps {
  label: string;
  value: string;
  options: SpecialtySourceOption[];
  exclude?: string;
  onChange: (value: string) => void;
}

export function SourceSelector({ label, value, options, exclude, onChange }: SourceSelectorProps) {
  const filteredOptions = useMemo(
    () => options.filter((source) => source.value !== exclude),
    [exclude, options],
  );

  return (
    <SearchableSelect
      label={label}
      value={value}
      options={filteredOptions}
      placeholder="Type to search sources..."
      noResultsLabel="No matching sources."
      onChange={onChange}
    />
  );
}
