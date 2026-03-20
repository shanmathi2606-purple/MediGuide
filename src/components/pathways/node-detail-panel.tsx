'use client';

import type { PathwayNode } from '@/types';

interface NodeDetailPanelProps {
  node: PathwayNode | null;
  onClose: () => void;
}

export function NodeDetailPanel({ node, onClose }: NodeDetailPanelProps) {
  return (
    <aside className="rounded-[2rem] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-600 dark:text-teal-300">Node detail</p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
            {node?.label || 'Select a pathway node'}
          </h2>
        </div>
        {node ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-3 py-1 text-sm dark:border-slate-700"
          >
            Clear
          </button>
        ) : null}
      </div>

      {node ? (
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <p>{node.description}</p>
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Guideline reference</p>
            <p className="mt-2 font-medium text-slate-900 dark:text-white">{node.guidelineRef}</p>
          </div>
          <div className="space-y-3">
            {node.citations.map((citation) => (
              <div key={`${node.id}-${citation.id}`} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="font-medium text-slate-900 dark:text-white">
                  [{citation.id}] {citation.source}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Page {citation.page}, {citation.section}
                </p>
                <p className="mt-2">{citation.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Use the flowchart to inspect a step in the treatment pathway.
        </p>
      )}
    </aside>
  );
}
