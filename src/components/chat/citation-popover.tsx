'use client';

import type { Citation } from '@/types';

interface CitationPopoverProps {
  citation: Citation;
  onClose: () => void;
}

export function CitationPopover({ citation, onClose }: CitationPopoverProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-3xl border border-white/10 bg-white p-6 shadow-2xl dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="citation-title"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-600 dark:text-teal-300">
              Citation {citation.id}
            </p>
            <h3 id="citation-title" className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
              {citation.source}
            </h3>
          </div>
          <button
            type="button"
            className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
          <p>
            <span className="font-semibold">Section:</span> {citation.section || 'Unspecified'}
          </p>
          <p>
            <span className="font-semibold">Page:</span> {citation.page || 'Unknown'}
          </p>
          {citation.evidenceGrade ? (
            <p>
              <span className="font-semibold">Evidence grade:</span> {citation.evidenceGrade}
            </p>
          ) : null}
          {citation.publicationDate ? (
            <p>
              <span className="font-semibold">Publication date:</span> {citation.publicationDate}
            </p>
          ) : null}
          <div className="rounded-2xl bg-slate-100 p-4 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-100">
            {citation.excerpt || 'No excerpt available.'}
          </div>
        </div>
      </div>
    </div>
  );
}
