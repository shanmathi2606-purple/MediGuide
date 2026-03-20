'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#0f766e', '#0ea5e9', '#7c3aed', '#ef4444', '#f59e0b', '#10b981'];

interface SourcePieChartProps {
  data: Record<string, number>;
}

export function SourcePieChart({ data }: SourcePieChartProps) {
  const rows = Object.entries(data).map(([name, value]) => ({ name, value }));

  if (!rows.length) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">No source data yet.</p>;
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
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-4 flex flex-wrap gap-3">
        {rows.map((entry, index) => (
          <div key={entry.name} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
              aria-hidden="true"
            />
            {entry.name}
          </div>
        ))}
      </div>
    </div>
  );
}
