'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#c2652a', '#e8923a', '#a8561f', '#d4a574', '#78716c', '#57534e'];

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
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-4 flex flex-wrap gap-3">
        {rows.map((entry, index) => (
          <div key={entry.name} className="flex items-center gap-2 text-sm text-[var(--fg-secondary)]">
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
