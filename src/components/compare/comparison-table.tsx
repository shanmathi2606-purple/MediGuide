'use client';

import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Citation } from '@/types';
import { normalizeModelMarkdown, renderModelChildren } from '@/lib/markdown';

interface ComparisonTableProps {
  content: string;
  citationsA: Citation[];
  citationsB: Citation[];
  isLoading: boolean;
  sourceA: string;
  sourceB: string;
  topic: string;
}

function inferStageFromTopic(topic: string): string | null {
  const lower = topic.toLowerCase();
  if (lower.includes('metastatic') || lower.includes('stage iv') || lower.includes('stage 4')) return 'stage-iv';
  if (lower.includes('stage iii') || lower.includes('stage 3')) return 'stage-iii';
  if (lower.includes('stage ii') || lower.includes('stage 2')) return 'stage-ii';
  if (lower.includes('stage i') || lower.includes('stage 1')) return 'stage-i';
  return null;
}

export function ComparisonTable({
  content,
  citationsA,
  citationsB,
  isLoading,
  sourceA,
  sourceB,
  topic,
}: ComparisonTableProps) {
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="ui-state-card ui-state-card-loading text-sm">
        <div className="flex items-center gap-3">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
          Generating comparison from the selected sources.
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="ui-state-card text-sm">
        Pick two sources and a topic to generate a side-by-side comparison.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
        <div className="prose-custom prose-compare max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children, ...props }) => <p {...props}>{renderModelChildren(children)}</p>,
              li: ({ children, ...props }) => <li {...props}>{renderModelChildren(children)}</li>,
              td: ({ children, ...props }) => <td {...props}>{renderModelChildren(children)}</td>,
              th: ({ children, ...props }) => <th {...props}>{renderModelChildren(children)}</th>,
            }}
          >
            {normalizeModelMarkdown(content)}
          </ReactMarkdown>
        </div>
      </div>

      <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--accent)]">Pathway Decision</p>
        <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--fg)]">
          Choose which strategy to follow next.
        </h3>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--fg-secondary)]">
          After comparing the approaches, pick the source you want to follow and open the treatment pathway view with that decision carried forward.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {[sourceA, sourceB].map((source) => {
            const stage = inferStageFromTopic(topic);
            const params = new URLSearchParams();
            params.set('strategy', source);
            if (topic.trim().length > 0) params.set('topic', topic);
            if (stage) params.set('stage', stage);
            const href = `/pathways?${params.toString()}`;
            return (
              <button
                key={source}
                type="button"
                onClick={() => router.push(href)}
                className="rounded-full border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-2 text-sm font-medium text-[var(--fg-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--fg)] text-wrap-anywhere"
              >
                Follow {source}
              </button>
            );
          })}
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
    <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
      <h3 className="text-lg font-semibold text-[var(--fg)]">{title}</h3>
      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--fg-muted)]">No citations returned.</p>
        ) : (
          items.map((citation) => (
            <div
              key={`${title}-${citation.id}`}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4 text-sm"
            >
              <p className="font-medium text-[var(--fg)]">
                [{citation.id}] {citation.source}
              </p>
              <p className="mt-1 text-[var(--fg-muted)]">
                Page {citation.page}, {citation.section}
              </p>
              <p className="mt-2 text-[var(--fg-secondary)] text-wrap-anywhere">{citation.excerpt}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
