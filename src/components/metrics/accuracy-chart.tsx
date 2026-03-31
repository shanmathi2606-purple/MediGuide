'use client';

import { useMemo } from 'react';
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
        topic: TOPIC_LABELS[topic],
        RAG: Math.round((rag / total) * 100),
        'Non-RAG': Math.round((nonRag / total) * 100),
      }))
      .sort((a, b) => b.RAG - a.RAG);
  }, [results]);

  return (
    <div className="rounded-2xl border border-[var(--border)] p-5" style={{ background: 'var(--bg-card)' }}>
      <h3 className="text-sm font-semibold text-[var(--fg)] mb-4">Accuracy by Topic Category</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="topic"
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
          />
          <YAxis
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(12,18,32,0.95)',
              border: '1px solid rgba(0,212,255,0.15)',
              borderRadius: '12px',
              fontSize: '12px',
              color: '#e2e8f0',
            }}
            formatter={(value) => `${value}%`}
          />
          <Legend
            wrapperStyle={{ fontSize: '11px', color: 'var(--fg-muted)' }}
          />
          <Bar dataKey="RAG" fill="#00d4ff" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Non-RAG" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
