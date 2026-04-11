'use client';

import { useEffect, useState } from 'react';
import { NodeDetailPanel } from '@/components/pathways/node-detail-panel';
import { PathwayFlow } from '@/components/pathways/pathway-flow';
import type { PathwayNode, StagePathway } from '@/types';

const STAGES = ['stage-i', 'stage-ii', 'stage-iii', 'stage-iv'] as const;

interface PathwaysClientPageProps {
  initialStage: (typeof STAGES)[number];
  decisionTopic?: string;
  decisionStrategy?: string;
}

export function PathwaysClientPage({
  initialStage,
  decisionTopic,
  decisionStrategy,
}: PathwaysClientPageProps) {
  const [stage, setStage] = useState<(typeof STAGES)[number]>(initialStage);
  const [pathway, setPathway] = useState<StagePathway | null>(null);
  const [selectedNode, setSelectedNode] = useState<PathwayNode | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPathway() {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({ stage });
        if (decisionTopic) params.set('topic', decisionTopic);
        if (decisionStrategy) params.set('strategy', decisionStrategy);

        const response = await fetch(`/api/pathways?${params.toString()}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(typeof data?.error === 'string' ? data.error : 'Failed to load pathway.');
        }

        setPathway(data as StagePathway);
        setSelectedNode(null);
      } catch (err) {
        setPathway(null);
        setSelectedNode(null);
        setError(err instanceof Error ? err.message : 'Failed to load pathway.');
      } finally {
        setIsLoading(false);
      }
    }

    void loadPathway();
  }, [decisionStrategy, decisionTopic, stage]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--accent)]">Pathways</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--fg)]">Treatment pathway visualizer</h1>
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          Dynamic stage-based pathways generated from retrieved guideline context and tied back to visible citations.
        </p>
      </div>

      {decisionStrategy || decisionTopic ? (
        <div className="mb-6 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-4 text-sm text-[var(--fg-secondary)]">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--accent)]">Comparison Decision</p>
          <p className="mt-2">
            {decisionStrategy ? `Following ${decisionStrategy}` : 'Pathway decision selected'}
            {decisionTopic ? ` for ${decisionTopic}` : ''}.
            {' '}Review the stage view below and inspect the nodes that best match this strategy.
          </p>
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap gap-2">
        {STAGES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStage(item)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              item === stage
                ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_0_15px_rgba(0,212,255,0.3)]'
                : 'border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)]'
            }`}
          >
            {item.replace('stage-', 'Stage ').toUpperCase()}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="ui-state-card ui-state-card-loading text-sm">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
            Loading pathway...
          </div>
        </div>
      ) : error ? (
        <div className="ui-state-card ui-state-card-error p-6 text-sm">
          {error}
        </div>
      ) : pathway ? (
        <>
          <div className="mb-6 glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--fg)]">{pathway.title}</h2>
            <p className="mt-3 text-sm text-[var(--fg-secondary)]">{pathway.description}</p>
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.4fr_0.7fr]">
            <PathwayFlow pathway={pathway} onSelectNode={setSelectedNode} selectedStrategy={decisionStrategy} />
            <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} selectedStrategy={decisionStrategy} />
          </div>
        </>
      ) : (
        <div className="ui-state-card text-sm">
          No pathway data available.
        </div>
      )}
    </div>
  );
}
