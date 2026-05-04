'use client';

import { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { BenchmarkResult } from '@/types';

interface AccuracyChartProps {
  results: BenchmarkResult[];
  compact?: boolean;
}

export function AccuracyChart({ results, compact }: AccuracyChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const data = useMemo(() => {
    const byTopic = new Map<string, { rag: number; nonRag: number; total: number }>();
    for (const r of results) {
      const entry = byTopic.get(r.topic) ?? { rag: 0, nonRag: 0, total: 0 };
      entry.total++;
      if (r.ragCorrect) entry.rag++;
      if (r.nonRagCorrect) entry.nonRag++;
      byTopic.set(r.topic, entry);
    }
    return Array.from(byTopic.entries())
      .map(([topic, { rag, nonRag, total }]) => ({
        topic: topic.charAt(0).toUpperCase() + topic.slice(1),
        RAG: Math.round((rag / total) * 100),
        'Non-RAG': Math.round((nonRag / total) * 100),
      }))
      .sort((a, b) => b.RAG - a.RAG);
  }, [results]);

  if (!ready) {
    return <div className="rounded-2xl border border-[var(--border)] p-5" style={{ background: 'var(--bg-card)', height: compact ? 220 : 390 }} />;
  }

  const chartH = compact ? 160 : 300;
  const cardH = compact ? 220 : 390;

  return (
    <div className="rounded-2xl border border-[var(--border)] p-5 flex flex-col" style={{ background: 'var(--bg-card)', height: cardH }}>
      <h3 className="text-sm font-semibold text-[var(--fg)] mb-4">Accuracy by Topic Category</h3>
      <ResponsiveContainer width="100%" height={chartH} minWidth={0} minHeight={chartH} debounce={50}>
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
