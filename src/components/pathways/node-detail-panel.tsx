'use client';

import type { PathwayNode } from '@/types';

interface NodeDetailPanelProps {
  node: PathwayNode | null;
  onClose: () => void;
}

export function NodeDetailPanel({ node, onClose }: NodeDetailPanelProps) {
  return (
    <aside className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">Node detail</p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">
            {node?.label || 'Select a pathway node'}
          </h2>
        </div>
        {node ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border)] px-3 py-1 text-sm text-[var(--fg-muted)] transition hover:text-[var(--fg)]"
          >
            Clear
          </button>
        ) : null}
      </div>

      {node ? (
        <div className="space-y-4 text-sm text-[var(--fg-secondary)]">
          <p>{node.description}</p>
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--fg-muted)]">Guideline reference</p>
            <p className="mt-2 font-medium text-[var(--fg)]">{node.guidelineRef}</p>
          </div>
          <div className="space-y-3">
            {node.citations.map((citation) => (
              <div key={`${node.id}-${citation.id}`} className="rounded-2xl border border-[var(--border)] p-4">
                <p className="font-medium text-[var(--fg)]">
                  [{citation.id}] {citation.source}
                </p>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">
                  Page {citation.page}, {citation.section}
                </p>
                <p className="mt-2">{citation.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--fg-muted)]">
          Use the flowchart to inspect a step in the treatment pathway.
        </p>
      )}
    </aside>
  );
}
