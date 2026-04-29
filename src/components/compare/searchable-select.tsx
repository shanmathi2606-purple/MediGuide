'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export interface SearchableOption {
  label: string;
  value: string;
  group?: string;
}

interface SearchableSelectProps {
  label: string;
  value: string;
  options: SearchableOption[];
  placeholder: string;
  onChange: (value: string) => void;
  noResultsLabel?: string;
}

export function SearchableSelect({
  label,
  value,
  options,
  placeholder,
  onChange,
  noResultsLabel = 'No matching options.',
}: SearchableSelectProps) {
  const wrapperRef = useRef<HTMLLabelElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedOption = options.find((option) => option.value === value) ?? null;

  useEffect(() => {
    function onDocumentPointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (!wrapperRef.current?.contains(target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', onDocumentPointerDown);
    return () => document.removeEventListener('mousedown', onDocumentPointerDown);
  }, []);

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(normalized) ||
        option.value.toLowerCase().includes(normalized) ||
        (option.group?.toLowerCase().includes(normalized) ?? false),
    );
  }, [options, query]);

  function open() {
    if (isOpen) return;
    // Standard combobox behavior: opening shows full list, typing narrows it.
    setQuery('');
    setIsOpen(true);
  }

  function handleSelect(option: SearchableOption) {
    onChange(option.value);
    setQuery(option.label);
    setIsOpen(false);
  }

  function renderLabel(optionLabel: string) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return optionLabel;

    const index = optionLabel.toLowerCase().indexOf(normalized);
    if (index < 0) return optionLabel;

    const start = optionLabel.slice(0, index);
    const match = optionLabel.slice(index, index + normalized.length);
    const end = optionLabel.slice(index + normalized.length);

    return (
      <>
        {start}
        <span className="font-semibold text-[var(--accent)]">{match}</span>
        {end}
      </>
    );
  }

  function renderRows() {
    const rows: ReactNode[] = [];
    let previousGroup = '__none__';

    for (const option of filteredOptions) {
      const group = option.group?.trim() ?? '';

      if (group && group !== previousGroup) {
        rows.push(
          <div
            key={`group-${group}`}
            className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-black"
          >
            {group}
          </div>,
        );
      }

      previousGroup = group || '__none__';
      const selected = option.value === value;
      rows.push(
        <button
          key={option.value}
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => handleSelect(option)}
          className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition ${
            selected
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--fg)] hover:bg-[var(--bg-secondary)]'
          }`}
        >
          <span className="truncate">{renderLabel(option.label)}</span>
        </button>,
      );
    }

    return rows;
  }

  return (
    <label ref={wrapperRef} className="block">
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.25em] text-[var(--fg-secondary)]">{label}</span>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={isOpen ? query : (selectedOption?.label ?? '')}
          placeholder={placeholder}
          onFocus={() => {
            open();
            inputRef.current?.select();
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            open();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false);
              inputRef.current?.blur();
              return;
            }

            if (event.key === 'ArrowDown' && !isOpen) {
              open();
              return;
            }

            if (event.key === 'Enter' && filteredOptions.length === 1) {
              event.preventDefault();
              handleSelect(filteredOptions[0]);
            }
          }}
          className="ui-control w-full px-4 py-3 pr-10 text-sm"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-label={label}
        />
        <button
          type="button"
          onClick={() => {
            if (isOpen) {
              setIsOpen(false);
              return;
            }
            open();
            inputRef.current?.focus();
          }}
          className="absolute inset-y-0 right-2 my-auto h-7 rounded-md px-2 text-[var(--fg-muted)] transition hover:bg-[var(--bg-secondary)] hover:text-[var(--fg)]"
          aria-label={`Toggle ${label} options`}
        >
          <svg className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      {isOpen ? (
        <div className="relative">
          <div id={listboxId} role="listbox" className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg-card)] py-1 shadow-[var(--shadow-glow)]">
            {filteredOptions.length > 0 ? (
              renderRows()
            ) : (
              <p className="px-3 py-2 text-xs text-[var(--fg-muted)]">{noResultsLabel}</p>
            )}
          </div>
        </div>
      ) : null}
    </label>
  );
}
