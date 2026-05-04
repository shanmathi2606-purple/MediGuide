'use client';

import { useState } from 'react';
import { MetricsContainer } from '@/components/metrics/metrics-container';
import { getBenchmarkResults } from '@/lib/benchmark';
import type { BenchmarkSummary } from '@/types';

export function MetricsPageClient() {
  const [summary, setSummary] = useState<BenchmarkSummary | null>(() => getBenchmarkResults());

  return (
    <main className="min-h-screen px-6 pt-20 pb-12" style={{ background: 'var(--bg)' }}>
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--accent-strong)]">
            Performance Analysis
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-[var(--fg)] md:text-5xl">
            RAG vs Non-RAG Metrics
          </h1>
        </div>
        <MetricsContainer summary={summary} onSummaryChange={setSummary} />
      </div>
    </main>
  );
}
