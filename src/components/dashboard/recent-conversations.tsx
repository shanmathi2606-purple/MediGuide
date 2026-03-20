'use client';

import Link from 'next/link';
import type { StoredConversation } from '@/types';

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
          className="block rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-4 transition hover:border-[var(--accent-glow)] hover:shadow-[var(--shadow-sm)]"
        >
          <p className="text-sm font-medium text-[var(--fg)]">{conversation.title}</p>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            Updated {new Date(conversation.updatedAt).toLocaleString()}
          </p>
        </Link>
      ))}
    </div>
  );
}
