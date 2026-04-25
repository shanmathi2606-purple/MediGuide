import { getDB } from './db';
import { getCurrentUserId } from './current-user';
import type { StoredConversation } from '@/types';

const MAX_CONVERSATIONS = 200;
const WARN_THRESHOLD = 160;

async function getCachedConversationsForUser(userId: string): Promise<StoredConversation[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('conversations', 'by-updated');
  return all
    .filter((conversation) => conversation.userId === userId)
    .reverse() as StoredConversation[];
}

async function setCachedConversationsForUser(
  userId: string,
  conversations: StoredConversation[],
): Promise<void> {
  const db = await getDB();
  const all = await db.getAllFromIndex('conversations', 'by-updated');
  const ownIds = all
    .filter((conversation) => conversation.userId === userId)
    .map((conversation) => conversation.id);

  for (const conversationId of ownIds) {
    await db.delete('conversations', conversationId);
  }

  for (const conversation of conversations) {
    await db.put('conversations', { ...conversation, userId });
  }
}

async function setCachedConversationForUser(
  userId: string,
  conversation: StoredConversation,
): Promise<void> {
  const db = await getDB();
  await db.put('conversations', { ...conversation, userId });
}

async function getCachedConversationForUser(
  userId: string,
  id: string,
): Promise<StoredConversation | undefined> {
  const db = await getDB();
  const conversation = (await db.get('conversations', id)) as
    | (StoredConversation & { userId?: string })
    | undefined;
  if (!conversation || conversation.userId !== userId) return undefined;
  return conversation;
}

async function deleteCachedConversationForUser(userId: string, id: string): Promise<void> {
  const db = await getDB();
  const conversation = await db.get('conversations', id);
  if (conversation?.userId === userId) {
    await db.delete('conversations', id);
  }
}

function sortByUpdatedDesc(conversations: StoredConversation[]): StoredConversation[] {
  return [...conversations].sort((a, b) => {
    const aTime = Date.parse(a.updatedAt);
    const bTime = Date.parse(b.updatedAt);
    return bTime - aTime;
  });
}

export async function getAllConversations(): Promise<StoredConversation[]> {
  const userId = await getCurrentUserId();

  try {
    const response = await fetch('/api/conversations', { method: 'GET', cache: 'no-store' });
    if (!response.ok) throw new Error('Failed to load conversations from server.');

    const payload = (await response.json()) as { conversations?: StoredConversation[] };
    const conversations = sortByUpdatedDesc(payload.conversations ?? []);
    await setCachedConversationsForUser(userId, conversations);
    return conversations;
  } catch {
    return getCachedConversationsForUser(userId);
  }
}

export async function getConversation(id: string): Promise<StoredConversation | undefined> {
  const userId = await getCurrentUserId();

  try {
    const response = await fetch(`/api/conversations?id=${encodeURIComponent(id)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (response.status === 404) {
      await deleteCachedConversationForUser(userId, id);
      return undefined;
    }
    if (!response.ok) throw new Error('Failed to load conversation from server.');

    const payload = (await response.json()) as { conversation?: StoredConversation };
    if (!payload.conversation) return undefined;
    await setCachedConversationForUser(userId, payload.conversation);
    return payload.conversation;
  } catch {
    return getCachedConversationForUser(userId, id);
  }
}

export async function saveConversation(conv: StoredConversation): Promise<void> {
  const userId = await getCurrentUserId();

  try {
    const response = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation: conv }),
    });
    if (!response.ok) throw new Error('Failed to save conversation to server.');
  } catch {
    // If server write fails, keep a local copy as cache/fallback.
  }

  await setCachedConversationForUser(userId, conv);
  await evictIfNeeded();
}

export async function deleteConversation(id: string): Promise<void> {
  const userId = await getCurrentUserId();

  try {
    await fetch(`/api/conversations?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch {
    // Keep cache behavior even if server delete fails.
  }

  await deleteCachedConversationForUser(userId, id);
}

export async function getConversationCount(): Promise<number> {
  const conversations = await getAllConversations();
  return conversations.length;
}

export async function isNearCapacity(): Promise<boolean> {
  const count = await getConversationCount();
  return count >= WARN_THRESHOLD;
}

async function evictIfNeeded(): Promise<void> {
  const userId = await getCurrentUserId();
  const conversations = await getCachedConversationsForUser(userId);
  if (conversations.length <= MAX_CONVERSATIONS) return;

  const toDelete = conversations.slice(MAX_CONVERSATIONS);
  for (const conversation of toDelete) {
    await deleteCachedConversationForUser(userId, conversation.id);
  }
}

export function generateConversationTitle(firstMessage: string): string {
  const trimmed = firstMessage.trim().slice(0, 60);
  if (firstMessage.trim().includes('?')) return trimmed;
  return `Chat about ${trimmed}`;
}
