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
  const [activeTab, setActiveTab] = useState<'rag' | 'nonrag'>('rag');
  const [showComparison, setShowComparison] = useState(false);
  const [copiedPanel, setCopiedPanel] = useState<'rag' | 'nonrag' | null>(null);

  const handleCopy = async (content: string, panel: 'rag' | 'nonrag') => {
    await navigator.clipboard.writeText(content);
    setCopiedPanel(panel);
    setTimeout(() => setCopiedPanel(null), 2000);
  };

  function renderPanel(kind: 'rag' | 'nonrag') {
    const isRag = kind === 'rag';
    const panelContent = isRag ? ragContent : nonRagContent;
    const panelCopied = copiedPanel === kind;

    return (
      <div
        key={kind}
        className={`w-full min-w-0 rounded-xl border border-[var(--glass-border)] overflow-hidden ${
          isStreaming && panelContent ? 'animate-pulse-subtle' : ''
        }`}
        style={{
          background: 'var(--glass)',
          backdropFilter: 'blur(12px)',
          borderTop: `3px solid ${isRag ? 'var(--accent)' : 'var(--accent2)'}`,
        }}
      >
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: isRag ? '#10b981' : '#ef4444',
                boxShadow: isRag ? '0 0 6px rgba(16,185,129,0.5)' : '0 0 6px rgba(239,68,68,0.5)',
              }}
            />
            <span className="text-xs font-semibold tracking-wide uppercase" style={{ color: isRag ? 'var(--accent)' : 'var(--accent2)' }}>
              {isRag ? 'RAG' : 'Non RAG'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy(panelContent, kind)}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] text-[var(--fg-muted)] transition ${
              isRag ? 'hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]' : 'hover:bg-[var(--accent2-soft)] hover:text-[var(--accent2)]'
            }`}
          >
            {panelCopied ? (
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
              {normalizeModelMarkdown(panelContent)}
            </ReactMarkdown>
            {isStreaming && panelContent && <span className="typing-cursor" />}
          </div>

          {isRag ? (
            ragCitations.length > 0 ? (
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
                        <span className="block text-xs font-medium text-[var(--fg-secondary)] group-hover/cite:text-[var(--fg)] truncate max-w-[180px]">
                          {citation.source}
                        </span>
                        <span className="block text-[10px] text-[var(--fg-muted)] truncate max-w-[180px]">
                          {citation.section}
                          {citation.page ? ` \u00B7 p.${citation.page}` : ''}
                          {citation.evidenceGrade ? ` \u00B7 ${citation.evidenceGrade}` : ''}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null
          ) : (
            <div className="mt-4 pt-3 border-t border-[var(--border)]">
              <p className="text-xs text-[var(--fg-muted)] italic">
                No citations &mdash; general knowledge only
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const activePanel = activeTab === 'rag' ? renderPanel('rag') : renderPanel('nonrag');

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] p-1"
          role="tablist"
          aria-label="Response mode tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rag'}
            onClick={() => setActiveTab('rag')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'rag'
                ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
            }`}
          >
            RAG
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'nonrag'}
            onClick={() => setActiveTab('nonrag')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'nonrag'
                ? 'bg-[var(--accent2)] text-white'
                : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
            }`}
          >
            Non RAG
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowComparison((value) => !value)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
            showComparison
              ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border)] text-[var(--fg-secondary)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)]'
          }`}
        >
          {showComparison ? 'Hide comparison' : 'Show comparison'}
        </button>
      </div>

      {showComparison ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {renderPanel('rag')}
          {renderPanel('nonrag')}
        </div>
      ) : (
        activePanel
      )}
    </div>
  );
}
