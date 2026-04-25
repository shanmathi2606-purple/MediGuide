import { NextRequest } from 'next/server';
import { generateComparison, embedText } from '@/lib/gemini';
import { queryDocuments } from '@/lib/chroma';
import { buildSystemPrompt } from '@/lib/prompts';
import { requireApiSession } from '@/lib/auth/api';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { sourceA, sourceB, topic, role = 'doctor', mode = 'clinical' } = await request.json();
    const embedding = await embedText(topic);
    const [chunksA, chunksB] = await Promise.all([
      queryDocuments(embedding, 6, { source: sourceA }),
      queryDocuments(embedding, 6, { source: sourceB }),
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
