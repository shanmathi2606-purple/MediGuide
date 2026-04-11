'use client';

import type { PathwayNode } from '@/types';

interface NodeDetailPanelProps {
  node: PathwayNode | null;
  onClose: () => void;
  selectedStrategy?: string;
}

function matchesStrategy(node: PathwayNode | null, selectedStrategy?: string) {
  if (!node || !selectedStrategy) return false;
  const lower = selectedStrategy.toLowerCase();
  return (
    node.guidelineRef.toLowerCase().includes(lower) ||
    node.citations.some((citation) => citation.source.toLowerCase().includes(lower))
  );
}

export function NodeDetailPanel({ node, onClose, selectedStrategy }: NodeDetailPanelProps) {
  const strategyMatch = matchesStrategy(node, selectedStrategy);
  return (
    <aside className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-glow)]">
      <div className="mb-1 h-[2px] w-12 rounded-full bg-[var(--accent)]" />
      <div className="mb-4 mt-4 flex items-start justify-between gap-4">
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
            className="rounded-full border border-[var(--border)] px-3 py-1 text-sm text-[var(--fg-muted)] transition hover:border-[var(--accent)] hover:text-[var(--fg)]"
          >
            Clear
          </button>
        ) : null}
      </div>

      {node ? (
        <div className="space-y-4 text-sm text-[var(--fg-secondary)]">
          {selectedStrategy ? (
            <div className={`rounded-2xl border p-4 ${strategyMatch ? 'border-[var(--accent)]/35 bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--bg-secondary)]'}`}>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--accent)]">Selected strategy</p>
              <p className="mt-2 font-medium text-[var(--fg)]">{selectedStrategy}</p>
              <p className="mt-2 text-xs">
                {strategyMatch
                  ? 'This node is directly supported by the strategy you chose from the comparison view.'
                  : 'This node remains in the stage pathway, but it is not the strongest match for the selected strategy.'}
              </p>
            </div>
          ) : null}
          <p className="text-wrap-anywhere">{node.description}</p>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--fg-muted)]">Guideline reference</p>
            <p className="mt-2 font-medium text-[var(--fg)] text-wrap-anywhere">{node.guidelineRef}</p>
          </div>
          <div className="space-y-3">
            {node.citations.map((citation) => (
              <div
                key={`${node.id}-${citation.id}`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4"
              >
                <p className="font-medium text-[var(--fg)]">
                  [{citation.id}] {citation.source}
                </p>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">
                  Page {citation.page}, {citation.section}
                </p>
                <p className="mt-2 text-wrap-anywhere">{citation.excerpt}</p>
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
