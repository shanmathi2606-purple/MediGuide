'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Citation } from '@/types';

interface ComparisonTableProps {
  content: string;
  citationsA: Citation[];
  citationsB: Citation[];
  isLoading: boolean;
}

export function ComparisonTable({ content, citationsA, citationsB, isLoading }: ComparisonTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-[2rem] border border-dashed border-slate-300 p-8 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Generating comparison from the selected sources.
      </div>
    );
  }

  if (!content) {
    return (
      <div className="rounded-[2rem] border border-dashed border-slate-300 p-8 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Pick two sources and a topic to generate a side-by-side comparison.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
        <div className="prose prose-sm max-w-none dark:prose-invert">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CitationList title="Source A citations" items={citationsA} />
        <CitationList title="Source B citations" items={citationsB} />
      </div>
    </div>
  );
}

function CitationList({ title, items }: { title: string; items: Citation[] }) {
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No citations returned.</p>
        ) : (
          items.map((citation) => (
            <div key={`${title}-${citation.id}`} className="rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-900">
              <p className="font-medium text-slate-900 dark:text-white">
                [{citation.id}] {citation.source}
              </p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                Page {citation.page}, {citation.section}
              </p>
              <p className="mt-2 text-slate-700 dark:text-slate-200">{citation.excerpt}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
