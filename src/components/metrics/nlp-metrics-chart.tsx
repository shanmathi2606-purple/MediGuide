'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import type { BenchmarkResult } from '@/types';

interface NlpMetricsChartProps {
  results: BenchmarkResult[];
}

const COLORS = {
  rag: 'var(--accent)',
  nonRag: 'var(--accent2)',
};

function pct(v: number) { return +(v * 100).toFixed(1); }

// Custom tooltip
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl px-3 py-2 text-xs"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
    >
      <p className="font-semibold mb-1">Q{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.fill }}>{p.name}: {p.value}%</p>
      ))}
    </div>
  );
}

export function NlpMetricsChart({ results }: NlpMetricsChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const bleuData = useMemo(() =>
    results.map((r, i) => ({
      q: i + 1,
      RAG: pct(r.ragBleu),
      'Non-RAG': pct(r.nonRagBleu),
    })), [results]);

  const precData = useMemo(() =>
    results.map((r, i) => ({
      q: i + 1,
      RAG: pct(r.ragPrecision),
      'Non-RAG': pct(r.nonRagPrecision),
    })), [results]);

  const recallData = useMemo(() =>
    results.map((r, i) => ({
      q: i + 1,
      RAG: pct(r.ragRecall),
      'Non-RAG': pct(r.nonRagRecall),
    })), [results]);

  const skeleton = <div className="rounded-2xl border border-[var(--border)] p-5 h-[260px]" style={{ background: 'var(--bg-card)' }} />;

  if (!ready) return <>{skeleton}{skeleton}{skeleton}</>;

  const sharedProps = {
    margin: { top: 8, right: 12, left: 0, bottom: 4 },
  };

  const axisProps = {
    tick: { fill: 'var(--fg-muted)', fontSize: 10 },
    axisLine: { stroke: 'var(--line-soft)' },
    tickLine: false as const,
  };

  function Chart({ title, data, color }: { title: string; data: any[]; color: string }) {
    return (
      <div className="rounded-2xl border border-[var(--border)] p-5" style={{ background: 'var(--bg-card)' }}>
        <h3 className="text-sm font-semibold mb-3" style={{ color }}>{title}</h3>
        <ResponsiveContainer width="100%" height={200} minWidth={0} minHeight={200} debounce={50}>
          <BarChart data={data} {...sharedProps} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line-soft)" vertical={false} />
            <XAxis dataKey="q" {...axisProps} label={{ value: 'Question #', position: 'insideBottom', offset: -2, fill: 'var(--fg-muted)', fontSize: 10 }} />
            <YAxis {...axisProps} unit="%" domain={[0, 100]} width={36} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
            <ReferenceLine y={50} stroke="var(--line-soft)" strokeDasharray="4 4" />
            <Bar dataKey="RAG" fill={COLORS.rag} radius={[3, 3, 0, 0]} maxBarSize={28} />
            <Bar dataKey="Non-RAG" fill={COLORS.nonRag} radius={[3, 3, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <>
      <Chart title="BLEU Score" data={bleuData} color="var(--accent)" />
      <Chart title="Precision" data={precData} color="#a78bfa" />
      <Chart title="Recall" data={recallData} color="#fb923c" />
    </>
  );
}
