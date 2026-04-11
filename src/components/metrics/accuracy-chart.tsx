'use client';

import { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { BenchmarkResult, QuestionTopic } from '@/types';

interface AccuracyChartProps {
  results: BenchmarkResult[];
}

const TOPIC_LABELS: Record<QuestionTopic, string> = {
  staging: 'Staging',
  chemotherapy: 'Chemo',
  surgery: 'Surgery',
  biomarkers: 'Biomarkers',
  immunotherapy: 'Immuno',
  epidemiology: 'Epidem.',
  radiation: 'Radiation',
  endoscopy: 'Endoscopy',
  hereditary: 'Hereditary',
};

export function AccuracyChart({ results }: AccuracyChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const data = useMemo(() => {
    const byTopic = new Map<QuestionTopic, { rag: number; nonRag: number; total: number }>();
    for (const r of results) {
      const entry = byTopic.get(r.topic) || { rag: 0, nonRag: 0, total: 0 };
      entry.total++;
      if (r.ragCorrect) entry.rag++;
      if (r.nonRagCorrect) entry.nonRag++;
      byTopic.set(r.topic, entry);
    }
    return Array.from(byTopic.entries())
      .map(([topic, { rag, nonRag, total }]) => ({
        topic: TOPIC_LABELS[topic as QuestionTopic] || 'Other',
        RAG: Math.round((rag / total) * 100),
        'Non-RAG': Math.round((nonRag / total) * 100),
      }))
      .filter((row) => Boolean(row.topic))
      .sort((a, b) => b.RAG - a.RAG);
  }, [results]);

  if (!ready) {
    return <div className="rounded-2xl border border-[var(--border)] p-5 h-[390px]" style={{ background: 'var(--bg-card)' }} />;
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] p-5 h-[390px] flex flex-col" style={{ background: 'var(--bg-card)' }}>
      <h3 className="text-sm font-semibold text-[var(--fg)] mb-4">Accuracy by Topic Category</h3>
      <ResponsiveContainer width="100%" height={300} minWidth={0} minHeight={300} debounce={50}>
        <BarChart data={data} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line-soft)" />
          <XAxis
            dataKey="topic"
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'var(--line-strong)' }}
            interval={0}
            tickMargin={6}
          />
          <YAxis
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'var(--line-strong)' }}
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-strong)',
              borderRadius: '12px',
              fontSize: '12px',
              color: 'var(--fg)',
            }}
            formatter={(value) => `${value}%`}
          />
          <Legend
            wrapperStyle={{ fontSize: '11px', color: 'var(--fg-muted)' }}
          />
          <Bar dataKey="RAG" fill="var(--accent)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Non-RAG" fill="var(--accent2)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
