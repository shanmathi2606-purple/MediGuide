'use client';

import { useMemo, useState } from 'react';
import type { BenchmarkResult, QuestionTopic } from '@/types';

interface DetailsTableProps {
  results: BenchmarkResult[];
}

const TOPIC_LABELS: Record<QuestionTopic, string> = {
  staging: 'Staging',
  chemotherapy: 'Chemotherapy',
  surgery: 'Surgery',
  biomarkers: 'Biomarkers',
  immunotherapy: 'Immunotherapy',
  epidemiology: 'Epidemiology',
  radiation: 'Radiation',
  endoscopy: 'Endoscopy',
  hereditary: 'Hereditary',
};

const ALL_TOPICS: QuestionTopic[] = ['staging', 'chemotherapy', 'surgery', 'biomarkers', 'immunotherapy', 'epidemiology', 'radiation', 'endoscopy', 'hereditary'];

type SortKey = 'questionId' | 'topic' | 'ragTime' | 'nonRagTime' | 'ragCitations';

export function DetailsTable({ results }: DetailsTableProps) {
  const [topicFilter, setTopicFilter] = useState<QuestionTopic | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('questionId');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    let data = topicFilter === 'all' ? results : results.filter((r) => r.topic === topicFilter);
    data = [...data].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string') return sortAsc ? av.localeCompare(bv as string) : (bv as string).localeCompare(av);
      return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return data;
  }, [results, topicFilter, sortKey, sortAsc]);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  function rowColor(r: BenchmarkResult): string {
    if (r.ragCorrect && r.nonRagCorrect) return 'rgba(16,185,129,0.06)';
    if (r.ragCorrect && !r.nonRagCorrect) return 'rgba(0,212,255,0.06)';
    if (!r.ragCorrect && r.nonRagCorrect) return 'rgba(139,92,246,0.06)';
    return 'rgba(239,68,68,0.06)';
  }

  const sortIcon = (key: SortKey) => (sortKey === key ? (sortAsc ? ' ↑' : ' ↓') : '');

  return (
    <div className="rounded-2xl border border-[var(--border)] overflow-hidden" style={{ background: 'var(--bg-card)' }}>
      <div className="flex items-center gap-3 px-5 py-3 border-b border-[var(--border)]">
        <span className="text-xs text-[var(--fg-muted)]">Filter:</span>
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value as QuestionTopic | 'all')}
          className="ui-control px-2 py-1 text-xs"
        >
          <option value="all">All Topics</option>
          {ALL_TOPICS.map((t) => (
            <option key={t} value={t}>{TOPIC_LABELS[t]}</option>
          ))}
        </select>
        <span className="text-[10px] text-[var(--fg-muted)] ml-auto">
          {filtered.length} of {results.length} questions
        </span>
      </div>

      <div className="flex flex-wrap gap-3 px-5 py-2 border-b border-[var(--border)] text-[10px] text-[var(--fg-muted)]">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: 'rgba(16,185,129,0.3)' }} /> Both correct</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: 'rgba(0,212,255,0.3)' }} /> RAG only</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: 'rgba(139,92,246,0.3)' }} /> Non-RAG only</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: 'rgba(239,68,68,0.3)' }} /> Both wrong</span>
      </div>

      <div className="overflow-x-auto max-h-[500px] overflow-y-auto no-scrollbar">
        <table className="w-full text-xs">
          <thead className="sticky top-0 z-10" style={{ background: 'var(--bg-secondary)' }}>
            <tr>
              <th className="px-4 py-2.5 text-left font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('questionId')}>
                #{sortIcon('questionId')}
              </th>
              <th className="px-4 py-2.5 text-left font-medium text-[var(--fg-muted)]">Question</th>
              <th className="px-4 py-2.5 text-left font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('topic')}>
                Topic{sortIcon('topic')}
              </th>
              <th className="px-4 py-2.5 text-center font-medium text-[var(--fg-muted)] whitespace-nowrap">RAG</th>
              <th className="px-4 py-2.5 text-center font-medium text-[var(--fg-muted)] whitespace-nowrap">Non-RAG</th>
              <th className="px-4 py-2.5 text-right font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('ragTime')}>
                RAG Time{sortIcon('ragTime')}
              </th>
              <th className="px-4 py-2.5 text-right font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('nonRagTime')}>
                Non-RAG Time{sortIcon('nonRagTime')}
              </th>
              <th className="px-4 py-2.5 text-right font-medium text-[var(--fg-muted)] cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('ragCitations')}>
                Citations{sortIcon('ragCitations')}
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.questionId} style={{ background: rowColor(r) }} className="border-t border-[var(--border)] hover:bg-[var(--bg-card-hover)] transition-colors">
                <td className="px-4 py-2 text-[var(--fg-muted)] whitespace-nowrap">{r.questionId}</td>
                <td className="px-4 py-2 text-[var(--fg)] max-w-[320px] text-wrap-anywhere">{r.question}</td>
                <td className="px-4 py-2 text-[var(--fg-muted)] whitespace-nowrap">{TOPIC_LABELS[r.topic]}</td>
                <td className="px-4 py-2 text-center">
                  {r.ragCorrect
                    ? <span className="text-emerald-500 font-semibold">Yes</span>
                    : <span className="text-red-500 font-semibold">No</span>}
                </td>
                <td className="px-4 py-2 text-center">
                  {r.nonRagCorrect
                    ? <span className="text-emerald-500 font-semibold">Yes</span>
                    : <span className="text-red-500 font-semibold">No</span>}
                </td>
                <td className="px-4 py-2 text-right text-[var(--fg-muted)] whitespace-nowrap">{(r.ragTime / 1000).toFixed(1)}s</td>
                <td className="px-4 py-2 text-right text-[var(--fg-muted)] whitespace-nowrap">{(r.nonRagTime / 1000).toFixed(1)}s</td>
                <td className="px-4 py-2 text-right text-[var(--accent)] font-medium whitespace-nowrap">{r.ragCitations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
