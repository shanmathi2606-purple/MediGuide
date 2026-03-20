'use client';

import { useState } from 'react';
import type { Citation } from '@/types';
import { ComparisonTable } from './comparison-table';
import { SourceSelector } from './source-selector';
import { TopicSelector } from './topic-selector';

export function CompareContainer() {
  const [sourceA, setSourceA] = useState('NCCN Guidelines');
  const [sourceB, setSourceB] = useState('ESMO Guidelines');
  const [topic, setTopic] = useState('staging');
  const [comparison, setComparison] = useState('');
  const [citationsA, setCitationsA] = useState<Citation[]>([]);
  const [citationsB, setCitationsB] = useState<Citation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/guidelines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceA,
          sourceB,
          topic,
          role: 'doctor',
          mode: 'clinical',
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Comparison failed');

      setComparison(data.comparison || '');
      setCitationsA(data.citationsA || []);
      setCitationsB(data.citationsB || []);
    } catch (event) {
      setError(event instanceof Error ? event.message : 'Comparison failed');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--accent)]">Compare</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--fg)]">Guideline comparison tool</h1>
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          Compare two guidance sources on the same topic using the current RAG backend and Gemini synthesis.
        </p>
      </div>

      <div className="grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-sm)] lg:grid-cols-[1fr_1fr_0.9fr_auto] lg:items-end">
        <SourceSelector label="Source A" value={sourceA} exclude={sourceB} onChange={setSourceA} />
        <SourceSelector label="Source B" value={sourceB} exclude={sourceA} onChange={setSourceB} />
        <TopicSelector value={topic} onChange={setTopic} />
        <button
          type="button"
          onClick={() => void generate()}
          disabled={isLoading}
          className="h-12 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? 'Comparing...' : 'Compare'}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      ) : null}

      <div className="mt-6">
        <ComparisonTable content={comparison} citationsA={citationsA} citationsB={citationsB} isLoading={isLoading} />
      </div>
    </div>
  );
}
