'use client';

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface TopicChartProps {
  data: Record<string, number>;
}

export function TopicChart({ data }: TopicChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const rows = Object.entries(data)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  if (!rows.length) {
    return <p className="text-sm text-[var(--fg-muted)]">No topic data yet.</p>;
  }

  if (!ready) {
    return <div className="h-full min-h-[340px] w-full" />;
  }

  return (
    <div className="h-full min-h-[340px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={1} debounce={50}>
        <BarChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" />
          <XAxis
            dataKey="topic"
            tick={{ fontSize: 12, fill: 'var(--fg-secondary)', fontWeight: 500 }}
            interval={0}
            angle={-10}
            height={50}
            axisLine={{ stroke: 'var(--line-strong)' }}
            tickLine={{ stroke: 'var(--line-strong)' }}
            tickMargin={4}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12, fill: 'var(--fg-secondary)', fontWeight: 500 }}
            axisLine={{ stroke: 'var(--line-strong)' }}
            tickLine={{ stroke: 'var(--line-strong)' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f1629',
              border: '1px solid rgba(0,212,255,0.2)',
              borderRadius: '12px',
              color: '#e2e8f0',
              fontSize: '13px',
            }}
            cursor={{ fill: 'rgba(0,212,255,0.04)' }}
          />
          <Bar dataKey="count" fill="#00d4ff" radius={[10, 10, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
