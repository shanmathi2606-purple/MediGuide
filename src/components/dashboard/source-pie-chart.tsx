'use client';

import { useEffect, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#00d4ff', '#8b5cf6', '#22d3ee', '#a78bfa', '#06b6d4', '#7c3aed'];

interface SourcePieChartProps {
  data: Record<string, number>;
}

export function SourcePieChart({ data }: SourcePieChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const sorted = Object.entries(data)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.name.localeCompare(b.name);
    });

  const MAX_SEGMENTS = 5;
  const MAX_WITH_TIES = 10;
  const topRows = sorted.slice(0, MAX_SEGMENTS);
  const cutoffValue = topRows[topRows.length - 1]?.value;

  let cutoffIndex = MAX_SEGMENTS;
  while (
    cutoffIndex < sorted.length &&
    sorted[cutoffIndex].value === cutoffValue &&
    topRows.length < MAX_WITH_TIES
  ) {
    topRows.push(sorted[cutoffIndex]);
    cutoffIndex += 1;
  }

  const remainingTotal = sorted.slice(cutoffIndex).reduce((sum, item) => sum + item.value, 0);
  const rows = remainingTotal > 0 ? [...topRows, { name: 'Other sources', value: remainingTotal }] : topRows;

  if (!rows.length) {
    return <p className="text-sm text-[var(--fg-muted)]">No source data yet.</p>;
  }

  if (!ready) {
    return <div className="h-80 w-full" />;
  }

  return (
    <div className="w-full min-w-0">
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={1} debounce={50}>
          <PieChart margin={{ top: 12, right: 8, left: 8, bottom: 10 }}>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              innerRadius={46}
              outerRadius={76}
              paddingAngle={3}
              cx="50%"
              cy="50%"
            >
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
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3">
        <div className="grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
        {rows.map((entry, index) => (
          <div key={`legend-${entry.name}`} className="flex min-w-0 items-center gap-2">
            <span
              className="h-3 w-3 shrink-0 rounded-[2px]"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span className="truncate text-[var(--fg-secondary)]" title={entry.name}>
              {entry.name}
            </span>
          </div>
        ))}
        </div>
      </div>
    </div>
  );
}
