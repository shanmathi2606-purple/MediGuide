'use client';

import { useEffect, useState } from 'react';
import { NodeDetailPanel } from '@/components/pathways/node-detail-panel';
import { PathwayFlow } from '@/components/pathways/pathway-flow';
import type { PathwayNode, StagePathway } from '@/types';

const STAGES = ['stage-i', 'stage-ii', 'stage-iii', 'stage-iv'] as const;

export default function PathwaysPage() {
  const [stage, setStage] = useState<(typeof STAGES)[number]>('stage-i');
  const [pathway, setPathway] = useState<StagePathway | null>(null);
  const [selectedNode, setSelectedNode] = useState<PathwayNode | null>(null);

  useEffect(() => {
    async function loadPathway() {
      const response = await fetch(`/api/pathways?stage=${stage}`);
      const data = (await response.json()) as StagePathway;
      setPathway(data);
      setSelectedNode(null);
    }

    void loadPathway();
  }, [stage]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--accent)]">Pathways</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--fg)]">Treatment pathway visualizer</h1>
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          Structured stage-based pathways derived from guideline summaries. Nodes are deterministic JSON, not LLM generated.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {STAGES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStage(item)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              item === stage
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg-secondary)] text-[var(--fg-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            {item.replace('stage-', 'Stage ').toUpperCase()}
          </button>
        ))}
      </div>

      {pathway ? (
        <>
          <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-sm)]">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--fg)]">{pathway.title}</h2>
            <p className="mt-3 text-sm text-[var(--fg-secondary)]">{pathway.description}</p>
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.4fr_0.7fr]">
            <PathwayFlow pathway={pathway} onSelectNode={setSelectedNode} />
            <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-sm text-[var(--fg-muted)]">
          Loading pathway...
        </div>
      )}
    </div>
  );
}
