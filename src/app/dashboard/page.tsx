'use client';

import { useEffect, useState } from 'react';
import { RecentConversations } from '@/components/dashboard/recent-conversations';
import { SourcePieChart } from '@/components/dashboard/source-pie-chart';
import { StatsCounter } from '@/components/dashboard/stats-counter';
import { TopicChart } from '@/components/dashboard/topic-chart';
import { getAllConversations } from '@/stores/conversations';
import { getDashboardStats } from '@/stores/stats';
import type { DashboardStats, StoredConversation } from '@/types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [conversations, setConversations] = useState<StoredConversation[]>([]);

  useEffect(() => {
    void getDashboardStats().then(setStats);
    void getAllConversations().then((items) => setConversations(items.slice(0, 8)));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-8 flex max-w-3xl flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-teal-600 dark:text-teal-300">Task 17</p>
        <h1 className="text-4xl font-semibold text-slate-900 dark:text-white">Usage dashboard</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Local-only analytics from IndexedDB. Nothing here depends on a remote analytics service.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatsCounter label="Questions" value={stats?.totalQuestions ?? 0} hint="Total prompts recorded locally." />
        <StatsCounter
          label="Topic breadth"
          value={Object.keys(stats?.topicCounts ?? {}).length}
          hint="Unique taxonomy matches across your prompts."
        />
        <StatsCounter
          label="Sources cited"
          value={Object.keys(stats?.sourceCounts ?? {}).length}
          hint="Distinct guideline sources referenced so far."
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Popular topics</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Keyword extraction from your questions.</p>
          <div className="mt-6">
            <TopicChart data={stats?.topicCounts ?? {}} />
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Most referenced sources</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Guidelines cited across saved answers.</p>
          <div className="mt-6">
            <SourcePieChart data={stats?.sourceCounts ?? {}} />
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-[2rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Recent conversations</h2>
        <div className="mt-6">
          <RecentConversations conversations={conversations} />
        </div>
      </div>
    </div>
  );
}
