'use client';

import { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { BenchmarkResult } from '@/types';

interface ResponseTimeChartProps {
  results: BenchmarkResult[];
}

export function ResponseTimeChart({ results }: ResponseTimeChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const data = useMemo(() =>
    results.map((r, i) => ({
      index: i + 1,
      RAG: +(r.ragTime / 1000).toFixed(1),
      'Non-RAG': +(r.nonRagTime / 1000).toFixed(1),
    })),
  [results]);

  const xTicks = useMemo(() => {
    if (data.length === 0) return [];
    const ticks: number[] = [];
    for (let i = 2; i <= data.length; i += 2) ticks.push(i);
    if (ticks.length === 0) ticks.push(1);
    return ticks;
  }, [data]);

  if (!ready) {
    return <div className="rounded-2xl border border-[var(--border)] p-5 h-[342px]" style={{ background: 'var(--bg-card)' }} />;
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] p-5" style={{ background: 'var(--bg-card)' }}>
      <h3 className="text-sm font-semibold text-[var(--fg)] mb-4">Response Time per Question</h3>
      <ResponsiveContainer width="100%" height={300} minWidth={0} minHeight={300} debounce={50}>
        <LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 26 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line-soft)" />
          <XAxis
            dataKey="index"
            type="number"
            domain={[1, Math.max(data.length, 1)]}
            ticks={xTicks}
            allowDecimals={false}
            interval={0}
            minTickGap={0}
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'var(--line-strong)' }}
            label={{ value: 'Question #', position: 'insideBottom', offset: -14, fill: 'var(--fg-muted)', fontSize: 11 }}
          />
          <YAxis
            tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
            axisLine={{ stroke: 'var(--line-strong)' }}
            tickFormatter={(v) => `${v}s`}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-strong)',
              borderRadius: '12px',
              fontSize: '12px',
              color: 'var(--fg)',
            }}
            formatter={(value) => `${value}s`}
          />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ fontSize: '11px', color: 'var(--fg-muted)', paddingBottom: '6px' }}
          />
          <Line type="monotone" dataKey="RAG" stroke="var(--accent)" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Non-RAG" stroke="var(--accent2)" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
