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
      <div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-sm text-[var(--fg-muted)]">
        Generating comparison from the selected sources.
      </div>
    );
  }

  if (!content) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-sm text-[var(--fg-muted)]">
        Pick two sources and a topic to generate a side-by-side comparison.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6">
        <div className="prose-custom max-w-none">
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
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6">
      <h3 className="text-lg font-semibold text-[var(--fg)]">{title}</h3>
      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--fg-muted)]">No citations returned.</p>
        ) : (
          items.map((citation) => (
            <div key={`${title}-${citation.id}`} className="rounded-2xl bg-[var(--bg-secondary)] p-4 text-sm">
              <p className="font-medium text-[var(--fg)]">
                [{citation.id}] {citation.source}
              </p>
              <p className="mt-1 text-[var(--fg-muted)]">
                Page {citation.page}, {citation.section}
              </p>
              <p className="mt-2 text-[var(--fg-secondary)]">{citation.excerpt}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
