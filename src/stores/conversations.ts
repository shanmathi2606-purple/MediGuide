import { getDB } from './db';
import type { StoredConversation } from '@/types';

const MAX_CONVERSATIONS = 200;
const WARN_THRESHOLD = 160;

export async function getAllConversations(): Promise<StoredConversation[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('conversations', 'by-updated');
  return all.reverse() as StoredConversation[];
}

export async function getConversation(id: string): Promise<StoredConversation | undefined> {
  const db = await getDB();
  return db.get('conversations', id) as Promise<StoredConversation | undefined>;
}

export async function saveConversation(conv: StoredConversation): Promise<void> {
  const db = await getDB();
  await db.put('conversations', conv);
  await evictIfNeeded();
}

export async function deleteConversation(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('conversations', id);
}

export async function getConversationCount(): Promise<number> {
  const db = await getDB();
  return db.count('conversations');
}

export async function isNearCapacity(): Promise<boolean> {
  const count = await getConversationCount();
  return count >= WARN_THRESHOLD;
}

async function evictIfNeeded(): Promise<void> {
  const db = await getDB();
  const count = await db.count('conversations');
  if (count > MAX_CONVERSATIONS) {
    const oldest = await db.getAllFromIndex('conversations', 'by-updated');
    const toDelete = oldest.slice(0, count - MAX_CONVERSATIONS);
    for (const conv of toDelete) {
      await db.delete('conversations', conv.id);
    }
  }
}

export function generateConversationTitle(firstMessage: string): string {
  const trimmed = firstMessage.trim().slice(0, 60);
  if (firstMessage.trim().includes('?')) return trimmed;
  return `Chat about ${trimmed}`;
}
