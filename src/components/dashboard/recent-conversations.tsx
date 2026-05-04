'use client';

import Link from 'next/link';
import type { StoredConversation } from '@/types';
import { ClientTime } from '../shared/client-time';

interface RecentConversationsProps {
  conversations: StoredConversation[];
}

export function RecentConversations({ conversations }: RecentConversationsProps) {
  if (!conversations.length) {
    return <p className="text-sm text-[var(--fg-muted)]">No saved conversations yet.</p>;
  }

  return (
    <div className="space-y-3">
      {conversations.map((conversation) => (
        <Link
          key={conversation.id}
          href="/chat"
          className="glow-card block rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-4 transition hover:border-[var(--accent)] hover:shadow-[0_0_20px_rgba(0,212,255,0.1)]"
        >
          <p className="text-sm font-medium text-[var(--fg)]">{conversation.title}</p>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            Updated <ClientTime time={conversation.updatedAt} format="datetime" />
          </p>
        </Link>
      ))}
    </div>
  );
}
