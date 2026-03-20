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
        className={`max-w-3xl rounded-[2rem] px-5 py-4 shadow-sm ${
          isUser
            ? 'bg-slate-900 text-white'
            : 'border border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-50'
        }`}
      >
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">
          {isUser ? 'Question' : 'Answer'}
        </p>
        <div className="prose prose-sm max-w-none dark:prose-invert">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
        </div>

        {message.citations?.length ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-700">
            <span className="text-xs font-medium uppercase tracking-[0.25em] text-slate-400">Sources</span>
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
