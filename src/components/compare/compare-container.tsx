'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Citation } from '@/types';
import type { SpecialtySourceOption } from '@/lib/specialties';
import { getAllCompareSources, getAllCompareTopics } from '@/lib/specialties';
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

function deriveCompareState(
  compareSources: SpecialtySourceOption[],
  params?: Record<string, string | string[] | undefined>,
) {
  const sourceValues = compareSources.map((source) => source.value);
  const sourceAParam = getParamValue(params?.sourceA);
  const sourceBParam = getParamValue(params?.sourceB);
  const topicParam = getParamValue(params?.topic);

  const fallbackSourceA = compareSources[0]?.value ?? '';
  const fallbackSourceB = compareSources[1]?.value ?? fallbackSourceA;

  const sourceA = sourceAParam && sourceValues.includes(sourceAParam) ? sourceAParam : fallbackSourceA;
  const sourceBCandidate = sourceBParam && sourceValues.includes(sourceBParam) ? sourceBParam : fallbackSourceB;
  const sourceB = sourceBCandidate === sourceA
    ? sourceValues.find((value) => value !== sourceA) ?? sourceBCandidate
    : sourceBCandidate;

  const topic = typeof topicParam === 'string'
    ? topicParam.trim()
    : '';

  return {
    sourceA,
    sourceB,
    topic,
  };
}

function sanitizeLoadedSources(
  sources: Array<{ label?: string; value?: string }> | undefined,
  fallback: SpecialtySourceOption[],
): SpecialtySourceOption[] {
  if (!Array.isArray(sources) || sources.length === 0) return fallback;
  const merged = new Map<string, SpecialtySourceOption>();
  for (const source of sources) {
    const value = typeof source?.value === 'string' ? source.value.trim() : '';
    if (!value) continue;
    const label = typeof source?.label === 'string' && source.label.trim().length > 0
      ? source.label.trim()
      : value;
    merged.set(value, { value, label });
  }
  return merged.size > 0 ? [...merged.values()] : fallback;
}

function sanitizeLoadedTopics(topics: unknown, fallback: string[]): string[] {
  if (!Array.isArray(topics) || topics.length === 0) return fallback;
  const unique = new Set<string>();
  for (const topic of topics) {
    if (typeof topic !== 'string') continue;
    const value = topic.trim().toLowerCase();
    if (!value) continue;
    unique.add(value);
  }
  return unique.size > 0 ? [...unique] : fallback;
}

export function CompareContainer({ initialParams }: CompareContainerProps) {
  const fallbackSources = useMemo(() => getAllCompareSources(), []);
  const fallbackTopics = useMemo(() => getAllCompareTopics(), []);
  const [compareSources, setCompareSources] = useState<SpecialtySourceOption[]>(fallbackSources);
  const [compareTopics, setCompareTopics] = useState<string[]>(fallbackTopics);
  const initial = useMemo(
    () => deriveCompareState(fallbackSources, initialParams),
    [fallbackSources, initialParams],
  );
  const [sourceA, setSourceA] = useState(() => initial.sourceA);
  const [sourceB, setSourceB] = useState(() => initial.sourceB);
  const [topic, setTopic] = useState(() => initial.topic);
  const [comparison, setComparison] = useState('');
  const [citationsA, setCitationsA] = useState<Citation[]>([]);
  const [citationsB, setCitationsB] = useState<Citation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const autoRunRef = useRef(false);
  const hasAtLeastTwoSources = compareSources.length >= 2;

  useEffect(() => {
    let cancelled = false;

    async function loadDynamicOptions() {
      try {
        const response = await fetch('/api/guidelines', { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json() as {
          sources?: Array<{ label?: string; value?: string }>;
          topics?: string[];
        };
        if (cancelled) return;
        setCompareSources(sanitizeLoadedSources(data.sources, fallbackSources));
        setCompareTopics(sanitizeLoadedTopics(data.topics, fallbackTopics));
      } catch {
        // Keep fallback options when dynamic options endpoint is unavailable.
      }
    }

    void loadDynamicOptions();
    return () => {
      cancelled = true;
    };
  }, [fallbackSources, fallbackTopics]);

  useEffect(() => {
    const sourceValues = compareSources.map((source) => source.value);
    if (sourceValues.length === 0) return;
    if (!sourceValues.includes(sourceA)) {
      setSourceA(sourceValues[0] ?? '');
      return;
    }
    if (!sourceValues.includes(sourceB) || sourceA === sourceB) {
      const fallback = sourceValues.find((value) => value !== sourceA) ?? sourceA;
      setSourceB(fallback);
    }
  }, [compareSources, sourceA, sourceB]);

  useEffect(() => {
    if (topic.length === 0) return;
    if (!compareTopics.includes(topic)) {
      // Keep topic optional instead of forcing a default selection.
      setTopic('');
    }
  }, [compareTopics, topic]);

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
    if (autoRunRef.current) return;
    const hasDeepLinkParams = Boolean(
      getParamValue(initialParams?.topic) || getParamValue(initialParams?.sourceA) || getParamValue(initialParams?.sourceB),
    );
    if (!hasDeepLinkParams) return;
    autoRunRef.current = true;
    void generate();
    // initialParams is read once for deep-link bootstrap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function generate() {
    if (!sourceA || !sourceB) return;
    if (!hasAtLeastTwoSources) {
      setError('At least two indexed sources are required for comparison.');
      return;
    }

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
          Compare two guideline sources on the same topic using the current document-grounded RAG backend.
        </p>
      </div>

      <div
        ref={controlsRef}
        className="relative z-40 grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-glow)] lg:grid-cols-3"
      >
        <TopicSelector value={topic} options={compareTopics} onChange={setTopic} />
        <SourceSelector
          label="Source A"
          value={sourceA}
          options={compareSources}
          exclude={sourceB}
          onChange={setSourceA}
        />
        <SourceSelector
          label="Source B"
          value={sourceB}
          options={compareSources}
          exclude={sourceA}
          onChange={setSourceB}
        />
        <div className="lg:col-span-3">
          <button
            type="button"
            onClick={() => void generate()}
            disabled={isLoading || !hasAtLeastTwoSources}
            className="h-12 w-full rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 transition"
          >
            {isLoading ? 'Comparing...' : 'Compare'}
          </button>
        </div>
      </div>

      {!hasAtLeastTwoSources ? (
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--fg-secondary)]">
          Add or ingest more guideline sources to enable comparisons.
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 ui-state-card ui-state-card-error px-4 py-3 text-sm shadow-[0_0_15px_rgba(239,68,68,0.12)]">
          {error}
        </div>
      ) : null}

      <div className="relative z-10 mt-6">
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
