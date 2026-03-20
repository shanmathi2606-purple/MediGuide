'use client';

import type { Citation } from '@/types';

interface CitationPopoverProps {
  citation: Citation;
  onClose: () => void;
}

export function CitationPopover({ citation, onClose }: CitationPopoverProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-lg"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="citation-title"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--accent-text)]">
              Citation {citation.id}
            </p>
            <h3 id="citation-title" className="mt-2 font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--fg)]">
              {citation.source}
            </h3>
          </div>
          <button
            type="button"
            className="rounded-full border border-[var(--border-strong)] px-3 py-1 text-sm text-[var(--fg-secondary)] transition hover:bg-[var(--bg-secondary)]"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="space-y-3 text-sm text-[var(--fg-secondary)]">
          <p>
            <span className="font-semibold text-[var(--fg)]">Section:</span> {citation.section || 'Unspecified'}
          </p>
          <p>
            <span className="font-semibold text-[var(--fg)]">Page:</span> {citation.page || 'Unknown'}
          </p>
          {citation.evidenceGrade ? (
            <p className="flex items-center gap-2">
              <span className="font-semibold text-[var(--fg)]">Evidence grade:</span>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                {citation.evidenceGrade}
              </span>
            </p>
          ) : null}
          {citation.publicationDate ? (
            <p>
              <span className="font-semibold text-[var(--fg)]">Publication date:</span> {citation.publicationDate}
            </p>
          ) : null}
          <div className="rounded-xl bg-[var(--bg-secondary)] p-4 text-sm leading-6 text-[var(--fg-secondary)]">
            {citation.excerpt || 'No excerpt available.'}
          </div>
        </div>
      </div>
    </div>
  );
}
