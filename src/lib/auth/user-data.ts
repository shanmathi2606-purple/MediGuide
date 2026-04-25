import type { DashboardStats, StoredConversation } from '@/types';
import { extractTopics } from '@/lib/taxonomy';
import { decryptText, encryptText } from './crypto';
import { type DbConversationRow, type DbUserStatsRow, getAuthDb } from './db';

const MAX_CONVERSATIONS = 200;

function parseMessages(payload: string): StoredConversation['messages'] {
  try {
    const value = JSON.parse(payload) as StoredConversation['messages'];
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function parseStatsPayload(payload: string): DashboardStats {
  try {
    const parsed = JSON.parse(payload) as Partial<DashboardStats>;
    return {
      totalQuestions: parsed.totalQuestions ?? 0,
      topicCounts: parsed.topicCounts ?? {},
      sourceCounts: parsed.sourceCounts ?? {},
      recentConversations: parsed.recentConversations ?? [],
    };
  } catch {
    return {
      totalQuestions: 0,
      topicCounts: {},
      sourceCounts: {},
      recentConversations: [],
    };
  }
}

function serializeStats(stats: DashboardStats): string {
  return JSON.stringify({
    totalQuestions: stats.totalQuestions,
    topicCounts: stats.topicCounts,
    sourceCounts: stats.sourceCounts,
    recentConversations: stats.recentConversations,
  });
}

function mapConversation(row: DbConversationRow): StoredConversation {
  return {
    id: row.id,
    title: decryptText(row.title_encrypted),
    messages: parseMessages(decryptText(row.messages_encrypted)),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listConversationsForUser(userId: number): StoredConversation[] {
  const db = getAuthDb();
  const rows = db
    .prepare<[number], DbConversationRow>(
      'SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC',
    )
    .all(userId);
  return rows.map(mapConversation);
}

export function getConversationForUser(userId: number, id: string): StoredConversation | null {
  const db = getAuthDb();
  const row = db
    .prepare<[string, number], DbConversationRow>(
      'SELECT * FROM conversations WHERE id = ? AND user_id = ?',
    )
    .get(id, userId);
  return row ? mapConversation(row) : null;
}

export function upsertConversationForUser(userId: number, conversation: StoredConversation): void {
  const db = getAuthDb();
  db.prepare<[string, number, string, string, string, string]>(
    `
      INSERT INTO conversations (id, user_id, title_encrypted, messages_encrypted, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        user_id = excluded.user_id,
        title_encrypted = excluded.title_encrypted,
        messages_encrypted = excluded.messages_encrypted,
        created_at = excluded.created_at,
        updated_at = excluded.updated_at
    `,
  ).run(
    conversation.id,
    userId,
    encryptText(conversation.title),
    encryptText(JSON.stringify(conversation.messages ?? [])),
    conversation.createdAt,
    conversation.updatedAt,
  );

  const ids = db
    .prepare<[number, number], { id: string }>(
      `
        SELECT id FROM conversations
        WHERE user_id = ?
        ORDER BY updated_at DESC
        LIMIT -1 OFFSET ?
      `,
    )
    .all(userId, MAX_CONVERSATIONS)
    .map((row) => row.id);

  if (ids.length > 0) {
    const deleteStmt = db.prepare<[string, number]>(
      'DELETE FROM conversations WHERE id = ? AND user_id = ?',
    );
    const tx = db.transaction((conversationIds: string[]) => {
      for (const conversationId of conversationIds) {
        deleteStmt.run(conversationId, userId);
      }
    });
    tx(ids);
  }
}

export function deleteConversationForUser(userId: number, id: string): boolean {
  const db = getAuthDb();
  const result = db
    .prepare<[string, number]>('DELETE FROM conversations WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return result.changes > 0;
}

export function getDashboardStatsForUser(userId: number): DashboardStats {
  const db = getAuthDb();
  const row = db
    .prepare<[number], DbUserStatsRow>('SELECT * FROM user_stats WHERE user_id = ?')
    .get(userId);

  if (!row) {
    return {
      totalQuestions: 0,
      topicCounts: {},
      sourceCounts: {},
      recentConversations: [],
    };
  }

  return parseStatsPayload(decryptText(row.payload_encrypted));
}

export function recordQuestionForUser(
  userId: number,
  question: string,
  sources: string[],
  conversationId: string,
): DashboardStats {
  const db = getAuthDb();
  const current = getDashboardStatsForUser(userId);
  current.totalQuestions += 1;

  const topics = extractTopics(question);
  for (const topic of topics) {
    current.topicCounts[topic] = (current.topicCounts[topic] ?? 0) + 1;
  }

  for (const source of sources) {
    current.sourceCounts[source] = (current.sourceCounts[source] ?? 0) + 1;
  }

  current.recentConversations = [
    conversationId,
    ...current.recentConversations.filter((id) => id !== conversationId),
  ].slice(0, 20);

  const now = new Date().toISOString();
  db.prepare<[number, string, string]>(
    `
      INSERT INTO user_stats (user_id, payload_encrypted, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        payload_encrypted = excluded.payload_encrypted,
        updated_at = excluded.updated_at
    `,
  ).run(userId, encryptText(serializeStats(current)), now);

  return current;
}
