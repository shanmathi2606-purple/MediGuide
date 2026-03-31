'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface CitationChartProps {
  coverage: number;
}

export function CitationChart({ coverage }: CitationChartProps) {
  const data = [
    { name: 'With Citations', value: coverage },
    { name: 'Without Citations', value: 100 - coverage },
  ];

  const COLORS = ['#00d4ff', 'rgba(255,255,255,0.08)'];

  return (
    <div className="rounded-2xl border border-[var(--border)] p-5" style={{ background: 'var(--bg-card)' }}>
      <h3 className="text-sm font-semibold text-[var(--fg)] mb-4">Citation Coverage</h3>
      <div className="flex items-center justify-center">
        <div className="relative" style={{ width: 200, height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={85}
                paddingAngle={2}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
                stroke="none"
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={COLORS[i]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'rgba(12,18,32,0.95)',
                  border: '1px solid rgba(0,212,255,0.15)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#e2e8f0',
                }}
                formatter={(value) => `${Number(value).toFixed(1)}%`}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-[var(--accent)] font-[family-name:var(--font-display)]">
              {coverage.toFixed(1)}%
            </span>
            <span className="text-[10px] text-[var(--fg-muted)] uppercase tracking-wider">Cited</span>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-4 mt-3">
        <div className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
          With Citations
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
          Without
        </div>
      </div>
    </div>
  );
}
