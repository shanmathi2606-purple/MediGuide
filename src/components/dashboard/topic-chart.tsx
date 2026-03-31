'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface TopicChartProps {
  data: Record<string, number>;
}

export function TopicChart({ data }: TopicChartProps) {
  const rows = Object.entries(data)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  if (!rows.length) {
    return <p className="text-sm text-[var(--fg-muted)]">No topic data yet.</p>;
  }

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" />
          <XAxis
            dataKey="topic"
            tick={{ fontSize: 12, fill: '#94a3b8' }}
            interval={0}
            angle={-18}
            height={60}
            axisLine={{ stroke: '#1e293b' }}
            tickLine={{ stroke: '#1e293b' }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12, fill: '#94a3b8' }}
            axisLine={{ stroke: '#1e293b' }}
            tickLine={{ stroke: '#1e293b' }}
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
