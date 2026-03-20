import { getDB } from './db';
import type { DashboardStats } from '@/types';
import { extractTopics } from '@/lib/taxonomy';

const STATS_ID = 'dashboard-stats';

async function getStats(): Promise<DashboardStats> {
  const db = await getDB();
  const stats = await db.get('stats', STATS_ID);
  if (stats) return stats as DashboardStats;
  return { id: STATS_ID, totalQuestions: 0, topicCounts: {}, sourceCounts: {}, recentConversations: [] } as DashboardStats & { id: string };
}

export async function getDashboardStats(): Promise<DashboardStats> { return getStats(); }

export async function recordQuestion(question: string, sources: string[], conversationId: string): Promise<void> {
  const db = await getDB();
  const stats = await getStats();
  stats.totalQuestions += 1;
  const topics = extractTopics(question);
  for (const topic of topics) { stats.topicCounts[topic] = (stats.topicCounts[topic] || 0) + 1; }
  for (const source of sources) { stats.sourceCounts[source] = (stats.sourceCounts[source] || 0) + 1; }
  stats.recentConversations = [conversationId, ...stats.recentConversations.filter((id) => id !== conversationId)].slice(0, 20);
  await db.put('stats', { ...stats, id: STATS_ID });
}
