'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Citation, Message } from '@/types';
import { CitationPill } from './citation-pill';

interface MessageBubbleProps {
  message: Message;
  onCitationClick: (citation: Citation) => void;
}

export function MessageBubble({ message, onCitationClick }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <article className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-3xl px-5 py-4 shadow-[var(--shadow-sm)] ${
          isUser
            ? 'rounded-2xl rounded-br-sm bg-[var(--accent)] text-white'
            : 'rounded-2xl rounded-bl-sm bg-[var(--bg-secondary)] text-[var(--fg)]'
        }`}
      >
        <p className={`mb-2 text-xs font-semibold uppercase tracking-[0.25em] ${isUser ? 'text-amber-200' : 'text-[var(--fg-muted)]'}`}>
          {isUser ? 'Question' : 'Answer'}
        </p>
        <div className={`prose-custom max-w-none ${isUser ? 'text-white [&_*]:text-white' : ''}`}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
        </div>

        {message.citations?.length ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
            <span className={`text-xs font-medium uppercase tracking-[0.25em] ${isUser ? 'text-amber-200' : 'text-[var(--fg-muted)]'}`}>Sources</span>
            <div className="flex flex-wrap gap-1">
              {message.citations.map((citation) => (
                <CitationPill key={`${message.id}-${citation.id}`} citation={citation} onClick={onCitationClick} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
