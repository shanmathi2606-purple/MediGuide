import { ChromaClient } from 'chromadb';
import type { Collection } from 'chromadb';
import type { DocumentChunk, Specialty } from '@/types';
import { chromaError } from './errors';

const COLLECTION_NAME = process.env.CHROMA_COLLECTION?.trim() || 'medical_guidelines';

let _client: ChromaClient | null = null;

export interface IndexedGuidelineSourceOption {
  label: string;
  value: string;
  count: number;
  organization?: string;
  specialty?: Specialty;
}

export interface IndexedGuidelineOptions {
  sources: IndexedGuidelineSourceOption[];
  topics: string[];
  scanned: number;
}

function getClient(): ChromaClient {
  if (_client) return _client;
  const chromaUrl = process.env.CHROMA_URL || 'http://localhost:8000';
  try {
    const parsed = new URL(chromaUrl);
    _client = new ChromaClient({
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : (parsed.protocol === 'https:' ? 443 : 80),
      ssl: parsed.protocol === 'https:',
    });
  } catch {
    _client = new ChromaClient({ path: chromaUrl });
  }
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
      metadatas: batchChunks.map((c) => c.metadata as unknown as Record<string, string | number | boolean>),
    });
  }
}

export async function queryDocuments(
  embedding: number[],
  topK: number = 8,
  filters?: Record<string, string | number | boolean>,
): Promise<DocumentChunk[]> {
  const collection = await getOrCreateCollection();
  const where = (() => {
    if (!filters) return undefined;
    const entries = Object.entries(filters).filter(([, value]) => value !== undefined);
    if (entries.length === 0) return undefined;

    if (entries.length === 1) {
      const [key, value] = entries[0];
      return { [key]: value } as Parameters<typeof collection.query>[0]['where'];
    }

    // Newer Chroma where parsing expects a single root operator when combining filters.
    return {
      $and: entries.map(([key, value]) => ({ [key]: { $eq: value } })),
    } as Parameters<typeof collection.query>[0]['where'];
  })();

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
      specialty: results.metadatas[0]?.[i]?.['specialty'] as Specialty | undefined,
      publisher: results.metadatas[0]?.[i]?.['publisher'] as string | undefined,
      guidelineType: results.metadatas[0]?.[i]?.['guidelineType'] as string | undefined,
      publicationDate: results.metadatas[0]?.[i]?.['publicationDate'] as string | undefined,
      evidenceGrade: results.metadatas[0]?.[i]?.['evidenceGrade'] as string | undefined,
      evidenceLevel: results.metadatas[0]?.[i]?.['evidenceLevel'] as string | undefined,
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

function normalizeTopic(section: string): string | null {
  const normalized = section
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return null;
  if (normalized === 'full document') return null;
  if (normalized === 'full text') return null;
  if (normalized === 'unknown section') return null;
  if (normalized.length < 3) return null;

  return normalized;
}

export async function getIndexedGuidelineOptions(params?: {
  specialty?: Specialty;
  maxScan?: number;
}): Promise<IndexedGuidelineOptions> {
  const collection = await getOrCreateCollection();
  const total = await collection.count();
  if (total === 0) return { sources: [], topics: [], scanned: 0 };

  const batchSize = 500;
  const maxScan = Math.max(200, params?.maxScan ?? 5000);
  const limit = Math.min(total, maxScan);
  const requestedSpecialty = params?.specialty;

  const sourceMap = new Map<string, IndexedGuidelineSourceOption>();
  const topicCounts = new Map<string, number>();

  let offset = 0;
  while (offset < limit) {
    const page = await collection.get({
      offset,
      limit: Math.min(batchSize, limit - offset),
      include: ['metadatas'],
    });

    for (const metadata of page.metadatas ?? []) {
      if (!metadata) continue;

      const specialty = (metadata['specialty'] as Specialty | undefined) ?? undefined;
      if (requestedSpecialty && specialty && specialty !== requestedSpecialty) continue;

      const source = String(metadata['source'] ?? '').trim();
      if (!source) continue;

      const organizationRaw = String(metadata['organization'] ?? '').trim();
      const organization = organizationRaw && organizationRaw !== 'Unknown' ? organizationRaw : undefined;

      const existing = sourceMap.get(source);
      if (existing) {
        existing.count += 1;
      } else {
        sourceMap.set(source, {
          label: source,
          value: source,
          count: 1,
          organization,
          specialty,
        });
      }

      const section = String(metadata['section'] ?? '').trim();
      const topic = normalizeTopic(section);
      if (!topic) continue;
      topicCounts.set(topic, (topicCounts.get(topic) ?? 0) + 1);
    }

    offset += batchSize;
  }

  const sources = [...sourceMap.values()].sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.label.localeCompare(b.label);
  });

  const topics = [...topicCounts.entries()]
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    })
    .slice(0, 24)
    .map(([topic]) => topic);

  return {
    sources,
    topics,
    scanned: limit,
  };
}
