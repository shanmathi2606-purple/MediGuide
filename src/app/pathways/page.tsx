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
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-teal-600 dark:text-teal-300">Task 19</p>
        <h1 className="mt-2 text-4xl font-semibold text-slate-900 dark:text-white">Treatment pathway visualizer</h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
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
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
            }`}
          >
            {item.replace('stage-', 'Stage ').toUpperCase()}
          </button>
        ))}
      </div>

      {pathway ? (
        <>
          <div className="mb-6 rounded-[2rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">{pathway.title}</h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{pathway.description}</p>
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.4fr_0.7fr]">
            <PathwayFlow pathway={pathway} onSelectNode={setSelectedNode} />
            <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />
          </div>
        </>
      ) : (
        <div className="rounded-[2rem] border border-dashed border-slate-300 p-8 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Loading pathway...
        </div>
      )}
    </div>
  );
}
