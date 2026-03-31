'use client';

import { useEffect, useRef, useState } from 'react';
import type { Citation } from '@/types';
import { gsap } from '@/lib/gsap-init';
import { ComparisonTable } from './comparison-table';
import { SourceSelector } from './source-selector';
import { TopicSelector } from './topic-selector';

interface CompareContainerProps {
  initialParams?: Record<string, string | string[] | undefined>;
}

function getParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function CompareContainer({ initialParams }: CompareContainerProps) {
  const topicParam = getParamValue(initialParams?.topic);
  const sourceAParam = getParamValue(initialParams?.sourceA);
  const sourceBParam = getParamValue(initialParams?.sourceB);

  const [sourceA, setSourceA] = useState(sourceAParam ?? 'NCCN Guidelines');
  const [sourceB, setSourceB] = useState(sourceBParam ?? 'ESMO Guidelines');
  const [topic, setTopic] = useState(topicParam ?? 'staging');
  const [comparison, setComparison] = useState('');
  const [citationsA, setCitationsA] = useState<Citation[]>([]);
  const [citationsB, setCitationsB] = useState<Citation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!controlsRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        controlsRef.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' },
      );
    }, controlsRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!topicParam) return;
    void generate();
    // Intentionally keyed only to search param values so deep links can auto-run once populated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicParam, sourceA, sourceB, topic]);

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

      <div
        ref={controlsRef}
        className="grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-glow)] lg:grid-cols-[1fr_1fr_0.9fr_auto] lg:items-end"
      >
        <SourceSelector label="Source A" value={sourceA} exclude={sourceB} onChange={setSourceA} />
        <SourceSelector label="Source B" value={sourceB} exclude={sourceA} onChange={setSourceB} />
        <TopicSelector value={topic} onChange={setTopic} />
        <button
          type="button"
          onClick={() => void generate()}
          disabled={isLoading}
          className="h-12 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 transition"
        >
          {isLoading ? 'Comparing...' : 'Compare'}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.15)]">
          {error}
        </div>
      ) : null}

      <div className="mt-6">
        <ComparisonTable
          content={comparison}
          citationsA={citationsA}
          citationsB={citationsB}
          isLoading={isLoading}
          sourceA={sourceA}
          sourceB={sourceB}
          topic={topic}
        />
      </div>
    </div>
  );
}
