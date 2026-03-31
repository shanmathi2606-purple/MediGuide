'use client';

import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { BenchmarkResult } from '@/types';

interface ResponseTimeChartProps {
  results: BenchmarkResult[];
}

export function ResponseTimeChart({ results }: ResponseTimeChartProps) {
  const data = useMemo(() =>
    results.map((r, i) => ({
      index: i + 1,
      RAG: +(r.ragTime / 1000).toFixed(1),
      'Non-RAG': +(r.nonRagTime / 1000).toFixed(1),
    })),
  [results]);

  return (
    <div className="rounded-2xl border border-[var(--border)] p-5" style={{ background: 'var(--bg-card)' }}>
      <h3 className="text-sm font-semibold text-[var(--fg)] mb-4">Response Time per Question</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="index"
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
            label={{ value: 'Question #', position: 'insideBottom', offset: -5, fill: 'var(--fg-muted)', fontSize: 11 }}
          />
          <YAxis
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
            tickFormatter={(v) => `${v}s`}
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(12,18,32,0.95)',
              border: '1px solid rgba(0,212,255,0.15)',
              borderRadius: '12px',
              fontSize: '12px',
              color: '#e2e8f0',
            }}
            formatter={(value) => `${value}s`}
          />
          <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--fg-muted)' }} />
          <Line type="monotone" dataKey="RAG" stroke="#00d4ff" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Non-RAG" stroke="#8b5cf6" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
