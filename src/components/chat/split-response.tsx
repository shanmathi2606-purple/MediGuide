'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Citation } from '@/types';
import { normalizeModelMarkdown, renderModelChildren } from '@/lib/markdown';

interface SplitResponseProps {
  ragContent: string;
  nonRagContent: string;
  ragCitations: Citation[];
  isStreaming: boolean;
  onCitationClick: (citation: Citation) => void;
}

export function SplitResponse({
  ragContent,
  nonRagContent,
  ragCitations,
  isStreaming,
  onCitationClick,
}: SplitResponseProps) {
  const [copiedPanel, setCopiedPanel] = useState<'rag' | 'nonrag' | null>(null);

  const handleCopy = async (content: string, panel: 'rag' | 'nonrag') => {
    await navigator.clipboard.writeText(content);
    setCopiedPanel(panel);
    setTimeout(() => setCopiedPanel(null), 2000);
  };

  return (
    <div className="flex flex-col md:flex-row gap-4 w-full">
      {/* RAG Panel */}
      <div
        className={`flex-1 min-w-0 rounded-xl border border-[var(--glass-border)] overflow-hidden ${
          isStreaming && ragContent ? 'animate-pulse-subtle' : ''
        }`}
        style={{
          background: 'var(--glass)',
          backdropFilter: 'blur(12px)',
          borderTop: '3px solid var(--accent)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.5)' }}
            />
            <span className="text-xs font-semibold tracking-wide uppercase text-[var(--accent)]">
              RAG On
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy(ragContent, 'rag')}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] text-[var(--fg-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
          >
            {copiedPanel === 'rag' ? (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy
              </>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3">
          <div className="prose-custom max-w-none text-sm leading-7 text-wrap-anywhere">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children, ...props }) => <p {...props}>{renderModelChildren(children)}</p>,
                li: ({ children, ...props }) => <li {...props}>{renderModelChildren(children)}</li>,
                td: ({ children, ...props }) => <td {...props}>{renderModelChildren(children)}</td>,
                th: ({ children, ...props }) => <th {...props}>{renderModelChildren(children)}</th>,
              }}
            >
              {normalizeModelMarkdown(ragContent)}
            </ReactMarkdown>
            {isStreaming && ragContent && <span className="typing-cursor" />}
          </div>

          {/* Citation pills */}
          {ragCitations.length > 0 && (
            <div className="mt-4 pt-3 border-t border-[var(--border)]">
              <p className="text-[10px] text-[var(--fg-muted)] uppercase tracking-wider mb-2">
                Sources
              </p>
              <div className="flex flex-wrap gap-2">
                {ragCitations.map((citation) => (
                  <button
                    key={citation.id}
                    type="button"
                    onClick={() => onCitationClick(citation)}
                    className="group/cite flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-left transition-all duration-200 hover:border-[var(--accent)]/40 hover:shadow-[0_0_12px_rgba(0,212,255,0.08)]"
                    style={{ background: 'var(--bg-secondary)' }}
                  >
                    <span
                      className="flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold shrink-0"
                      style={{
                        background: 'var(--accent-soft)',
                        color: 'var(--accent)',
                        border: '1px solid rgba(0,212,255,0.15)',
                      }}
                    >
                      {citation.id}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-[var(--fg-secondary)] group-hover/cite:text-[var(--fg)] truncate max-w-[140px]">
                        {citation.source}
                      </span>
                      <span className="block text-[10px] text-[var(--fg-muted)] truncate max-w-[140px]">
                        {citation.section}
                        {citation.page ? ` \u00B7 p.${citation.page}` : ''}
                        {citation.evidenceGrade ? ` \u00B7 ${citation.evidenceGrade}` : ''}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Non-RAG Panel */}
      <div
        className={`flex-1 min-w-0 rounded-xl border border-[var(--glass-border)] overflow-hidden ${
          isStreaming && nonRagContent ? 'animate-pulse-subtle' : ''
        }`}
        style={{
          background: 'var(--glass)',
          backdropFilter: 'blur(12px)',
          borderTop: '3px solid var(--accent2)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: '#ef4444', boxShadow: '0 0 6px rgba(239,68,68,0.5)' }}
            />
            <span className="text-xs font-semibold tracking-wide uppercase" style={{ color: 'var(--accent2)' }}>
              RAG Off
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy(nonRagContent, 'nonrag')}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] text-[var(--fg-muted)] transition hover:bg-[var(--accent2-soft)] hover:text-[var(--accent2)]"
          >
            {copiedPanel === 'nonrag' ? (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy
              </>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3">
          <div className="prose-custom max-w-none text-sm leading-7 text-wrap-anywhere">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children, ...props }) => <p {...props}>{renderModelChildren(children)}</p>,
                li: ({ children, ...props }) => <li {...props}>{renderModelChildren(children)}</li>,
                td: ({ children, ...props }) => <td {...props}>{renderModelChildren(children)}</td>,
                th: ({ children, ...props }) => <th {...props}>{renderModelChildren(children)}</th>,
              }}
            >
              {normalizeModelMarkdown(nonRagContent)}
            </ReactMarkdown>
            {isStreaming && nonRagContent && <span className="typing-cursor" />}
          </div>

          {/* No citations notice */}
          <div className="mt-4 pt-3 border-t border-[var(--border)]">
            <p className="text-xs text-[var(--fg-muted)] italic">
              No citations &mdash; general knowledge only
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
