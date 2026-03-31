'use client';

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#00d4ff', '#8b5cf6', '#22d3ee', '#a78bfa', '#06b6d4', '#7c3aed'];

interface SourcePieChartProps {
  data: Record<string, number>;
}

export function SourcePieChart({ data }: SourcePieChartProps) {
  const rows = Object.entries(data).map(([name, value]) => ({ name, value }));

  if (!rows.length) {
    return <p className="text-sm text-[var(--fg-muted)]">No source data yet.</p>;
  }

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius={60} outerRadius={96} paddingAngle={3}>
            {rows.map((entry, index) => (
              <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f1629',
              border: '1px solid rgba(0,212,255,0.2)',
              borderRadius: '12px',
              color: '#e2e8f0',
              fontSize: '13px',
            }}
          />
          <Legend
            formatter={(value: string) => (
              <span style={{ color: '#94a3b8', fontSize: '13px' }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
