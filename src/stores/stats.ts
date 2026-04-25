import { getDB } from './db';
import { getCurrentUserId } from './current-user';
import type { DashboardStats } from '@/types';
import { extractTopics } from '@/lib/taxonomy';

function statsIdForUser(userId: string): string {
  return `dashboard-stats:${userId}`;
}

function emptyStats(): DashboardStats {
  return {
    totalQuestions: 0,
    topicCounts: {},
    sourceCounts: {},
    recentConversations: [],
  };
}

async function getCachedStatsForUser(userId: string): Promise<DashboardStats> {
  const db = await getDB();
  const stats = await db.get('stats', statsIdForUser(userId));
  if (!stats) return emptyStats();
  return stats as DashboardStats;
}

async function setCachedStatsForUser(userId: string, stats: DashboardStats): Promise<void> {
  const db = await getDB();
  await db.put('stats', { ...stats, id: statsIdForUser(userId) });
}

function applyQuestionToStats(
  stats: DashboardStats,
  question: string,
  sources: string[],
  conversationId: string,
): DashboardStats {
  const next: DashboardStats = {
    totalQuestions: stats.totalQuestions + 1,
    topicCounts: { ...stats.topicCounts },
    sourceCounts: { ...stats.sourceCounts },
    recentConversations: [conversationId, ...stats.recentConversations.filter((id) => id !== conversationId)].slice(
      0,
      20,
    ),
  };

  const topics = extractTopics(question);
  for (const topic of topics) {
    next.topicCounts[topic] = (next.topicCounts[topic] || 0) + 1;
  }
  for (const source of sources) {
    next.sourceCounts[source] = (next.sourceCounts[source] || 0) + 1;
  }

  return next;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const userId = await getCurrentUserId();

  try {
    const response = await fetch('/api/user-stats', { method: 'GET', cache: 'no-store' });
    if (!response.ok) throw new Error('Failed to load stats from server.');

    const payload = (await response.json()) as { stats?: DashboardStats };
    const stats = payload.stats ?? emptyStats();
    await setCachedStatsForUser(userId, stats);
    return stats;
  } catch {
    return getCachedStatsForUser(userId);
  }
}

export async function recordQuestion(
  question: string,
  sources: string[],
  conversationId: string,
): Promise<void> {
  const userId = await getCurrentUserId();

  try {
    const response = await fetch('/api/user-stats', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, sources, conversationId }),
    });
    if (!response.ok) throw new Error('Failed to update server stats.');

    const payload = (await response.json()) as { stats?: DashboardStats };
    await setCachedStatsForUser(userId, payload.stats ?? emptyStats());
    return;
  } catch {
    const cached = await getCachedStatsForUser(userId);
    const updated = applyQuestionToStats(cached, question, sources, conversationId);
    await setCachedStatsForUser(userId, updated);
  }
}
