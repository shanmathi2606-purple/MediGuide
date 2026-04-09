'use client';

import { useEffect, useRef, useState } from 'react';
import { RecentConversations } from '@/components/dashboard/recent-conversations';
import { SourcePieChart } from '@/components/dashboard/source-pie-chart';
import { StatsCounter } from '@/components/dashboard/stats-counter';
import { TopicChart } from '@/components/dashboard/topic-chart';
import { gsap } from '@/lib/gsap-init';
import { getAllConversations } from '@/stores/conversations';
import { getDashboardStats } from '@/stores/stats';
import type { DashboardStats, StoredConversation } from '@/types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void getDashboardStats().then(setStats);
    void getAllConversations().then((items) => setConversations(items.slice(0, 8)));
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      const sections = containerRef.current!.querySelectorAll('[data-animate]');
      sections.forEach((section, i) => {
        gsap.fromTo(
          section,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            delay: i * 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 90%',
              toggleActions: 'play none none none',
            },
          },
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [stats, conversations]);

  return (
    <div ref={containerRef} className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div data-animate className="mb-8 flex max-w-3xl flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--accent)]">Analytics</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--fg)]">Usage dashboard</h1>
        <p className="text-sm text-[var(--fg-secondary)]">
          Local-only analytics from IndexedDB. Nothing here depends on a remote analytics service.
        </p>
      </div>

      <div data-animate className="grid gap-4 md:grid-cols-3">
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

      <div data-animate className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="glow-card flex h-full min-w-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">Popular topics</h2>
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">Keyword extraction from your questions.</p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">Top 8 topics shown.</p>
          <div className="mt-6 min-w-0 flex-1">
            <TopicChart data={stats?.topicCounts ?? {}} />
          </div>
        </div>

        <div className="glow-card h-full min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">Most referenced sources</h2>
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">Guidelines cited across saved answers.</p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">Top sources shown. Others grouped as Other.</p>
          <div className="mt-6 min-w-0">
            <SourcePieChart data={stats?.sourceCounts ?? {}} />
          </div>
        </div>
      </div>

      <div data-animate className="mt-6 glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">Recent conversations</h2>
        <div className="mt-6">
          <RecentConversations conversations={conversations} />
        </div>
      </div>
    </div>
  );
}
