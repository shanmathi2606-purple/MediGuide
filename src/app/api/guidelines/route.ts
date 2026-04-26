import { NextRequest } from 'next/server';
import { generateComparison, embedText } from '@/lib/gemini';
import { queryDocuments } from '@/lib/chroma';
import { buildSystemPrompt } from '@/lib/prompts';
import { requireApiSession } from '@/lib/auth/api';

const SOURCE_ALIASES: Record<string, string[]> = {
  'NCCN Gastric Cancer Guidelines': ['NCCN Gastric Cancer Guidelines', 'NCCN Guidelines'],
  'NCCN Guidelines': ['NCCN Gastric Cancer Guidelines', 'NCCN Guidelines'],
  'ESMO Gastric Cancer Guidelines': ['ESMO Gastric Cancer Guidelines', 'ESMO Guidelines'],
  'ESMO Guidelines': ['ESMO Gastric Cancer Guidelines', 'ESMO Guidelines'],
  'Japanese Gastric Cancer Treatment Guidelines': ['Japanese Gastric Cancer Treatment Guidelines'],
  'WHO Classification of Tumours: Digestive System': [
    'WHO Classification of Tumours: Digestive System',
    'WHO Gastric Cancer Publications',
    'WHO/IARC Publications',
  ],
  'WHO/IARC Publications': [
    'WHO Classification of Tumours: Digestive System',
    'WHO Gastric Cancer Publications',
    'WHO/IARC Publications',
  ],
  'AJCC Cancer Staging Manual, 8th Edition': [
    'AJCC Cancer Staging Manual, 8th Edition',
    'AJCC Staging Manual',
    'AJCC/TNM Staging Manual',
  ],
  'AJCC/TNM Staging Manual': [
    'AJCC Cancer Staging Manual, 8th Edition',
    'AJCC Staging Manual',
    'AJCC/TNM Staging Manual',
  ],
};

function getSourceAliases(source: string): string[] {
  return SOURCE_ALIASES[source] ?? [source];
}

async function queryBySourceAliases(embedding: number[], source: string, topK: number) {
  const aliases = getSourceAliases(source);
  const merged = new Map<string, Awaited<ReturnType<typeof queryDocuments>>[number]>();

  for (const alias of aliases) {
    const chunks = await queryDocuments(embedding, topK, { source: alias });
    for (const chunk of chunks) {
      if (!merged.has(chunk.id)) {
        merged.set(chunk.id, chunk);
      }
      if (merged.size >= topK) {
        return Array.from(merged.values()).slice(0, topK);
      }
    }
  }

  return Array.from(merged.values()).slice(0, topK);
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { sourceA, sourceB, topic, role = 'doctor', mode = 'clinical' } = await request.json();
    const embedding = await embedText(topic);
    const [chunksA, chunksB] = await Promise.all([
      queryBySourceAliases(embedding, sourceA, 6),
      queryBySourceAliases(embedding, sourceB, 6),
    ]);
    const contextA = chunksA.map((c) => c.content).join('\n\n');
    const contextB = chunksB.map((c) => c.content).join('\n\n');
    const systemPrompt = buildSystemPrompt(role, mode);
    const comparison = await generateComparison(systemPrompt, contextA, contextB, topic, sourceA, sourceB);
    return Response.json({
      comparison,
      citationsA: chunksA.map((c, i) => ({
        id: i + 1,
        source: c.metadata.source || 'Unknown source',
        page: c.metadata.page ?? 0,
        section: c.metadata.section || 'Unknown section',
        excerpt: (c.content || '').slice(0, 200),
        evidenceGrade: c.metadata.evidenceGrade,
        publicationDate: c.metadata.publicationDate,
      })),
      citationsB: chunksB.map((c, i) => ({
        id: i + 1,
        source: c.metadata.source || 'Unknown source',
        page: c.metadata.page ?? 0,
        section: c.metadata.section || 'Unknown section',
        excerpt: (c.content || '').slice(0, 200),
        evidenceGrade: c.metadata.evidenceGrade,
        publicationDate: c.metadata.publicationDate,
      })),
    });
  } catch (err) {
    console.error('Guidelines comparison failed:', err);
    return Response.json({ error: err instanceof Error ? err.message : 'Comparison failed' }, { status: 500 });
  }
}
