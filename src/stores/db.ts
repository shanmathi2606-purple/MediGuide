import { openDB, type IDBPDatabase } from 'idb';

interface GastricCancerDB {
  conversations: {
    key: string;
    value: { id: string; userId?: string; title: string; messages: unknown[]; createdAt: string; updatedAt: string };
    indexes: { 'by-updated': string };
  };
  stats: {
    key: string;
    value: { id: string; totalQuestions: number; topicCounts: Record<string, number>; sourceCounts: Record<string, number>; recentConversations: string[] };
  };
}

let dbPromise: Promise<IDBPDatabase<GastricCancerDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<GastricCancerDB>('gastric-cancer-rag', 1, {
      upgrade(db) {
        const convStore = db.createObjectStore('conversations', { keyPath: 'id' });
        convStore.createIndex('by-updated', 'updatedAt');
        db.createObjectStore('stats', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}
