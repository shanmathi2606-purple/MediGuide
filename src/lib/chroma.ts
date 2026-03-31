import { ChromaClient } from 'chromadb';
import type { Collection } from 'chromadb';
import type { DocumentChunk } from '@/types';
import { chromaError } from './errors';

const COLLECTION_NAME = 'gastric_cancer_guidelines';

let _client: ChromaClient | null = null;

function getClient(): ChromaClient {
  if (_client) return _client;
  const chromaUrl = process.env.CHROMA_URL || 'http://localhost:8000';
  _client = new ChromaClient({ path: chromaUrl });
  return _client;
}

export async function healthCheck(): Promise<boolean> {
  try {
    const client = getClient();
    await client.heartbeat();
    return true;
  } catch {
    return false;
  }
}

export async function getOrCreateCollection(): Promise<Collection> {
  const client = getClient();
  try {
    return await client.getOrCreateCollection({
      name: COLLECTION_NAME,
      metadata: { 'hnsw:space': 'cosine' },
    });
  } catch {
    throw chromaError();
  }
}

export async function addDocuments(chunks: DocumentChunk[], embeddings: number[][]): Promise<void> {
  const collection = await getOrCreateCollection();
  const batchSize = 5000;
  for (let i = 0; i < chunks.length; i += batchSize) {
    const batchChunks = chunks.slice(i, i + batchSize);
    const batchEmbeddings = embeddings.slice(i, i + batchSize);
    await collection.add({
      ids: batchChunks.map((c) => c.id),
      embeddings: batchEmbeddings,
      documents: batchChunks.map((c) => c.content),
      metadatas: batchChunks.map((c) => c.metadata as unknown as Record<string, string | number>),
    });
  }
}

export async function queryDocuments(
  embedding: number[],
  topK: number = 8,
  filters?: Record<string, string>,
): Promise<DocumentChunk[]> {
  const collection = await getOrCreateCollection();
  const where = filters
    ? (Object.entries(filters).reduce(
        (acc, [key, value]) => {
          acc[key] = value;
          return acc;
        },
        {} as Record<string, string>,
      ) as Parameters<typeof collection.query>[0]['where'])
    : undefined;

  const results = await collection.query({
    queryEmbeddings: [embedding],
    nResults: topK,
    where,
  });

  if (!results.ids[0]) return [];

  return results.ids[0].map((id, i) => ({
    id,
    content: results.documents[0]?.[i] ?? '',
    metadata: {
      source: String(results.metadatas[0]?.[i]?.['source'] ?? ''),
      organization: String(results.metadatas[0]?.[i]?.['organization'] ?? ''),
      page: Number(results.metadatas[0]?.[i]?.['page'] ?? 0),
      section: String(results.metadatas[0]?.[i]?.['section'] ?? ''),
      publicationDate: results.metadatas[0]?.[i]?.['publicationDate'] as string | undefined,
      evidenceGrade: results.metadatas[0]?.[i]?.['evidenceGrade'] as string | undefined,
    },
  }));
}

export async function getCollectionCount(): Promise<number> {
  try {
    const collection = await getOrCreateCollection();
    return await collection.count();
  } catch {
    return 0;
  }
}
