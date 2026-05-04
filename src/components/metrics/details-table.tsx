'use client';

import { useMemo, useState } from 'react';
import type { BenchmarkResult } from '@/types';

interface DetailsTableProps {
  results: BenchmarkResult[];
}

type SortKey = 'questionId' | 'topic' | 'ragTime' | 'nonRagTime' | 'ragCitations' | 'ragBleu' | 'nonRagBleu' | 'ragPrecision' | 'ragRecall';

function pct(v: number | undefined) { return v != null ? `${(v * 100).toFixed(0)}%` : '—'; }
function metricColor(a: number | undefined, b: number | undefined): { a: string; b: string } {
  if (a == null || b == null) return { a: 'var(--fg-muted)', b: 'var(--fg-muted)' };
  if (a > b) return { a: '#10b981', b: '#ef4444' };
  if (b > a) return { a: '#ef4444', b: '#10b981' };
  return { a: 'var(--fg-muted)', b: 'var(--fg-muted)' };
}

export function DetailsTable({ results }: DetailsTableProps) {
  const uniqueTopics = useMemo(() => Array.from(new Set(results.map((r) => r.topic))).sort(), [results]);
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('questionId');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    let data = topicFilter === 'all' ? results : results.filter((r) => r.topic === topicFilter);
    data = [...data].sort((a, b) => {
      const av = a[sortKey as keyof BenchmarkResult] as number | string;
      const bv = b[sortKey as keyof BenchmarkResult] as number | string;
      if (typeof av === 'string') return sortAsc ? av.localeCompare(bv as string) : (bv as string).localeCompare(av);
      return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return data;
  }, [results, topicFilter, sortKey, sortAsc]);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  }

  const sortIcon = (key: SortKey) => (sortKey === key ? (sortAsc ? ' ↑' : ' ↓') : '');

  return (
    <div className="rounded-2xl border border-[var(--border)] overflow-hidden" style={{ background: 'var(--bg-card)' }}>
      <div className="flex items-center gap-3 px-5 py-3 border-b border-[var(--border)]">
        <span className="text-xs text-[var(--fg-muted)]">Filter:</span>
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="ui-control px-2 py-1 text-xs"
        >
          <option value="all">All Topics</option>
          {uniqueTopics.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <span className="text-[10px] text-[var(--fg-muted)] ml-auto">
          {filtered.length} of {results.length} questions
        </span>
      </div>

      <div className="flex flex-wrap gap-3 px-5 py-2 border-b border-[var(--border)] text-[10px] text-[var(--fg-muted)]">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: '#10b981' }} /> RAG wins</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: '#ef4444' }} /> Non-RAG wins</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: 'var(--fg-muted)' }} /> Tied</span>
      </div>

      <div className="overflow-x-auto max-h-[560px] overflow-y-auto no-scrollbar">
        <table className="w-full text-xs">
          <thead className="sticky top-0 z-10" style={{ background: 'var(--bg-secondary)' }}>
            <tr>
              <th className="px-3 py-2.5 text-left font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('questionId')}>
                #{sortIcon('questionId')}
              </th>
              <th className="px-3 py-2.5 text-left font-medium text-[var(--fg-muted)]">Question</th>
              <th className="px-3 py-2.5 text-left font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('topic')}>
                Topic{sortIcon('topic')}
              </th>
              {/* BLEU */}
              <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap cursor-pointer select-none" style={{ color: 'var(--accent)' }} onClick={() => handleSort('ragBleu')}>
                RAG BLEU{sortIcon('ragBleu')}
              </th>
              <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap cursor-pointer select-none" style={{ color: 'var(--accent2)' }} onClick={() => handleSort('nonRagBleu')}>
                NR BLEU{sortIcon('nonRagBleu')}
              </th>
              {/* Precision */}
              <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap cursor-pointer select-none" style={{ color: 'var(--accent)' }} onClick={() => handleSort('ragPrecision')}>
                RAG Prec.{sortIcon('ragPrecision')}
              </th>
              <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent2)' }}>
                NR Prec.
              </th>
              {/* Recall */}
              <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap cursor-pointer select-none" style={{ color: 'var(--accent)' }} onClick={() => handleSort('ragRecall')}>
                RAG Recall{sortIcon('ragRecall')}
              </th>
              <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent2)' }}>
                NR Recall
              </th>
              {/* Timing */}
              <th className="px-3 py-2.5 text-right font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('ragTime')}>
                RAG Time{sortIcon('ragTime')}
              </th>
              <th className="px-3 py-2.5 text-right font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('nonRagTime')}>
                NR Time{sortIcon('nonRagTime')}
              </th>
              <th className="px-3 py-2.5 text-right font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('ragCitations')}>
                Cites{sortIcon('ragCitations')}
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const bleuC = metricColor(r.ragBleu, r.nonRagBleu);
              const precC = metricColor(r.ragPrecision, r.nonRagPrecision);
              const recC  = metricColor(r.ragRecall, r.nonRagRecall);
              return (
                <tr key={r.questionId} className="border-t border-[var(--border)] hover:bg-[var(--bg-card-hover)] transition-colors">
                  <td className="px-3 py-2 text-[var(--fg-muted)] whitespace-nowrap">{r.questionId}</td>
                  <td className="px-3 py-2 text-[var(--fg)] max-w-[260px] text-wrap-anywhere">{r.question}</td>
                  <td className="px-3 py-2 text-[var(--fg-muted)] whitespace-nowrap capitalize">{r.topic}</td>
                  <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: bleuC.a }}>{pct(r.ragBleu)}</td>
                  <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: bleuC.b }}>{pct(r.nonRagBleu)}</td>
                  <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: precC.a }}>{pct(r.ragPrecision)}</td>
                  <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: precC.b }}>{pct(r.nonRagPrecision)}</td>
                  <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: recC.a }}>{pct(r.ragRecall)}</td>
                  <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: recC.b }}>{pct(r.nonRagRecall)}</td>
                  <td className="px-3 py-2 text-right text-[var(--fg-muted)] whitespace-nowrap">{(r.ragTime / 1000).toFixed(1)}s</td>
                  <td className="px-3 py-2 text-right text-[var(--fg-muted)] whitespace-nowrap">{(r.nonRagTime / 1000).toFixed(1)}s</td>
                  <td className="px-3 py-2 text-right font-medium whitespace-nowrap" style={{ color: 'var(--accent)' }}>{r.ragCitations}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
