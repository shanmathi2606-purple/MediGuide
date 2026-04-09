'use client';

import { useEffect, useRef } from 'react';
import type { Citation } from '@/types';
import { gsap } from '@/lib/gsap-init';

interface CitationPopoverProps {
  citation: Citation;
  onClose: () => void;
}

export function CitationPopover({ citation, onClose }: CitationPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const isWebSource = citation.section?.startsWith('http') || false;

  useEffect(() => {
    if (!panelRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(panelRef.current, { x: 320, opacity: 0, duration: 0.35, ease: 'power3.out' });
    }, panelRef);

    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => { ctx.revert(); window.removeEventListener('keydown', handleEsc); };
  }, [onClose]);

  return (
    <div className="fixed inset-x-0 bottom-0 top-16 z-[60] flex justify-end" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      {/* Slide-in panel */}
      <div
        ref={panelRef}
        className="relative z-10 w-full max-w-md h-full overflow-y-auto border-l border-[var(--accent)]/10"
        style={{ background: 'var(--bg-secondary)' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="citation-title"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--border)]" style={{ background: 'var(--bg-secondary)' }}>
          <div className="flex items-center gap-3">
            <span
              className="flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid rgba(0,212,255,0.15)' }}
            >
              {citation.id}
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--accent)]">Source</p>
              <h3 id="citation-title" className="text-sm font-semibold text-[var(--fg)]">{citation.source}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--fg-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Meta */}
        <div className="px-6 py-5 space-y-4">
          {/* Web source link */}
          {isWebSource && (
            <a
              href={citation.section}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg p-3 text-sm text-[var(--accent)] transition hover:bg-[var(--accent-soft)] text-wrap-anywhere"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <span className="truncate">{citation.section}</span>
            </a>
          )}

          <div className="grid grid-cols-2 gap-3">
            {!isWebSource && (
              <MetaCard label="Section" value={citation.section || 'Unspecified'} />
            )}
            {!isWebSource && (
              <MetaCard label="Page" value={citation.page ? String(citation.page) : 'N/A'} />
            )}
            {citation.evidenceGrade && (
              <MetaCard label="Evidence" value={citation.evidenceGrade} accent />
            )}
            {citation.publicationDate && (
              <MetaCard label="Published" value={citation.publicationDate} />
            )}
          </div>

          {/* Excerpt */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--fg-muted)] mb-2">Excerpt</p>
            <div
              className="rounded-xl p-4 text-sm leading-7 text-[var(--fg-secondary)] text-wrap-anywhere"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              {citation.excerpt || 'No excerpt available.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetaCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg p-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--fg-muted)] mb-1">{label}</p>
      <p className={`text-sm font-medium ${accent ? 'text-[var(--amber)]' : 'text-[var(--fg)]'}`}>{value}</p>
    </div>
  );
}
