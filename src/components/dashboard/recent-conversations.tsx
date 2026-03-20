'use client';

import Link from 'next/link';
import type { StoredConversation } from '@/types';

interface RecentConversationsProps {
  conversations: StoredConversation[];
}

export function RecentConversations({ conversations }: RecentConversationsProps) {
  if (!conversations.length) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">No saved conversations yet.</p>;
  }

  return (
    <div className="space-y-3">
      {conversations.map((conversation) => (
        <Link
          key={conversation.id}
          href="/chat"
          className="block rounded-[1.5rem] border border-slate-200 bg-white px-4 py-4 transition hover:border-teal-400 dark:border-slate-800 dark:bg-slate-950"
        >
          <p className="text-sm font-medium text-slate-900 dark:text-white">{conversation.title}</p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Updated {new Date(conversation.updatedAt).toLocaleString()}
          </p>
        </Link>
      ))}
    </div>
  );
}
