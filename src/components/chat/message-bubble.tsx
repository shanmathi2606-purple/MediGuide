'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatAction, Citation, Message } from '@/types';
import { gsap } from '@/lib/gsap-init';
import { normalizeModelMarkdown, renderModelChildren } from '@/lib/markdown';

interface MessageBubbleProps {
  message: Message;
  onCitationClick: (citation: Citation) => void;
  onActionClick: (action: ChatAction) => void;
}

export function MessageBubble({ message, onCitationClick, onActionClick }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.from(ref.current, { opacity: 0, y: 16, duration: 0.4, ease: 'power2.out' });
    }, ref);
    return () => ctx.revert();
  }, []);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    return (
      <div ref={ref} className="flex justify-end py-3 group">
        <div className="max-w-[85%] md:max-w-[70%]">
          <div
            className="rounded-2xl rounded-br-md px-4 py-3 text-sm leading-relaxed"
            style={{
              background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
              color: 'var(--on-accent)',
              boxShadow: '0 2px 16px rgba(0,212,255,0.12)',
            }}
          >
            <span className="text-wrap-anywhere">{message.content}</span>
          </div>
          {/* Timestamp */}
          <p className="text-right mt-1 text-[10px] text-[var(--fg-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    );
  }

  const hasWebSources = message.citations?.some((c) => c.section?.startsWith('http'));

  // Assistant message
  return (
    <div ref={ref} className="py-4 group">
      {/* Avatar + label */}
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 bg-transparent"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}
        >
          <img src="/m-logo.svg" alt="M Logo" className="w-5 h-5 object-contain" />
        </div>
        <span className="text-xs font-medium text-[var(--fg-muted)]">MediGuide AI</span>
        {message.citations?.length ? (
          <span className="text-[10px] text-[var(--accent)] opacity-60">
            {message.citations.length} source{message.citations.length > 1 ? 's' : ''}
            {hasWebSources ? ' (incl. web)' : ''}
          </span>
        ) : null}
        {/* Timestamp */}
        <span className="text-[10px] text-[var(--fg-muted)] opacity-0 group-hover:opacity-100 transition-opacity ml-auto">
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {/* Content */}
      <div className="pl-8">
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
            {normalizeModelMarkdown(message.content)}
          </ReactMarkdown>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 mt-3 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] text-[var(--fg-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
          >
            {copied ? (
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
          <button
            type="button"
            onClick={() => setFeedback(feedback === 'up' ? null : 'up')}
            className={`rounded-lg p-1.5 transition ${
              feedback === 'up'
                ? 'text-emerald-600 bg-emerald-500/15'
                : 'text-[var(--fg-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
            }`}
          >
            <svg className="w-3 h-3" fill={feedback === 'up' ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setFeedback(feedback === 'down' ? null : 'down')}
            className={`rounded-lg p-1.5 transition ${
              feedback === 'down'
                ? 'text-red-600 bg-red-500/15'
                : 'text-[var(--fg-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
            }`}
          >
            <svg className="w-3 h-3" fill={feedback === 'down' ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10z" />
            </svg>
          </button>
        </div>

        {/* Inline citations bar */}
        {message.citations?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.citations.map((citation) => {
              const isWeb = citation.section?.startsWith('http');
              return (
                <button
                  key={`${message.id}-${citation.id}`}
                  type="button"
                  onClick={() => onCitationClick(citation)}
                  className="group/cite flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-left transition-all duration-200 hover:border-[var(--accent)]/40 hover:shadow-[0_0_12px_rgba(0,212,255,0.08)]"
                  style={{ background: 'var(--bg-secondary)' }}
                >
                  <span
                    className="flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold shrink-0"
                    style={{
                      background: isWeb ? 'rgba(139,92,246,0.12)' : 'var(--accent-soft)',
                      color: isWeb ? 'var(--accent2)' : 'var(--accent)',
                      border: isWeb ? '1px solid rgba(139,92,246,0.2)' : '1px solid rgba(0,212,255,0.15)',
                    }}
                  >
                    {citation.id}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-[var(--fg-secondary)] group-hover/cite:text-[var(--fg)] truncate">
                      {citation.source}
                    </span>
                    <span className="block text-[10px] text-[var(--fg-muted)] truncate">
                      {isWeb
                        ? (() => { try { return new URL(citation.section).hostname.replace('www.', ''); } catch { return 'web'; } })()
                        : `${citation.section}${citation.page ? ` \u00B7 p.${citation.page}` : ''}`
                      }
                      {citation.evidenceGrade ? ` \u00B7 ${citation.evidenceGrade}` : ''}
                    </span>
                  </span>
                  {isWeb ? (
                    <svg className="w-3 h-3 text-[var(--accent2)] shrink-0 ml-1 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                    </svg>
                  ) : (
                    <svg className="w-3 h-3 text-[var(--fg-muted)] group-hover/cite:text-[var(--accent)] shrink-0 ml-1 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        ) : null}

        {message.actions?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.actions.map((action) => (
              <button
                key={`${message.id}-${action.id}`}
                type="button"
                onClick={() => onActionClick(action)}
                className="rounded-full border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--fg-secondary)] transition hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
              >
                {action.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
