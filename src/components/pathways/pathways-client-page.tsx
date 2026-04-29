'use client';

import { useEffect, useState } from 'react';
import { NodeDetailPanel } from '@/components/pathways/node-detail-panel';
import { PathwayFlow } from '@/components/pathways/pathway-flow';
import type { PathwayNode, Specialty, StagePathway } from '@/types';
import { getSpecialtyConfig, normalizeSpecialty } from '@/lib/specialties';

const STAGES = ['stage-i', 'stage-ii', 'stage-iii', 'stage-iv'] as const;
const GENERAL_WORKFLOW_STEPS: Record<(typeof STAGES)[number], { label: string; description: string }> = {
  'stage-i': { label: 'Assessment', description: 'Initial clinical evaluation and baseline investigations.' },
  'stage-ii': { label: 'Differential', description: 'Possible diagnoses based on clinical findings.' },
  'stage-iii': { label: 'Confirmatory Tests', description: 'Tests used to confirm the diagnosis.' },
  'stage-iv': { label: 'Treatment Plan', description: 'Management plan based on confirmed diagnosis.' },
};

interface PathwaysClientPageProps {
  initialStage: (typeof STAGES)[number];
  initialSpecialty: Specialty;
  decisionTopic?: string;
  decisionStrategy?: string;
}

export function PathwaysClientPage({
  initialStage,
  initialSpecialty,
  decisionTopic,
  decisionStrategy,
}: PathwaysClientPageProps) {
  const [stage, setStage] = useState<(typeof STAGES)[number]>(initialStage);
  const specialty: Specialty = normalizeSpecialty(initialSpecialty);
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
        params.set('specialty', specialty);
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
  }, [decisionStrategy, decisionTopic, specialty, stage]);

  const specialtyConfig = getSpecialtyConfig(specialty);
  const isGeneral = specialty === 'general';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--accent)]">Pathways</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--fg)]">
          {isGeneral ? 'Clinical workflow visualizer' : 'Treatment pathway visualizer'}
        </h1>
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          {isGeneral
            ? (
              <>
                Dynamic workflow pathways generated from retrieved guideline context for <strong>{specialtyConfig.label}</strong> and tied back to visible citations.
              </>
            )
            : (
              <>
                Dynamic stage-based pathways generated from retrieved guideline context for <strong>{specialtyConfig.label}</strong> and tied back to visible citations.
              </>
            )}
        </p>
        <p className="mt-3 text-xs text-[var(--fg-muted)]">
          AI-generated summary based on guideline excerpts. Not a substitute for official clinical guidelines.
        </p>
      </div>

      {decisionStrategy || decisionTopic ? (
        <div className="mb-6 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-4 text-sm text-[var(--fg-secondary)]">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--accent)]">Comparison Decision</p>
          <p className="mt-2">
            {decisionStrategy ? `Following ${decisionStrategy}` : 'Pathway decision selected'}
            {decisionTopic ? ` for ${decisionTopic}` : ''}.
            {' '}
            {isGeneral
              ? 'Review the workflow step view below and inspect the nodes that best match this strategy.'
              : 'Review the stage view below and inspect the nodes that best match this strategy.'}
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
            {isGeneral
              ? GENERAL_WORKFLOW_STEPS[item].label
              : item.replace('stage-', 'Stage ').toUpperCase()}
          </button>
        ))}
      </div>

      <p className="mb-4 text-sm text-[var(--fg-muted)]">
        {GENERAL_WORKFLOW_STEPS[stage].description}
      </p>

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
