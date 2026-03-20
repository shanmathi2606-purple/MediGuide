import { NextRequest } from 'next/server';
import { generateComparison, embedText } from '@/lib/gemini';
import { queryDocuments } from '@/lib/chroma';
import { buildSystemPrompt } from '@/lib/prompts';

export async function POST(request: NextRequest) {
  try {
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
      citationsA: chunksA.map((c, i) => ({ id: i + 1, ...c.metadata, excerpt: c.content.slice(0, 200) })),
      citationsB: chunksB.map((c, i) => ({ id: i + 1, ...c.metadata, excerpt: c.content.slice(0, 200) })),
    });
  } catch { return Response.json({ error: 'Comparison failed' }, { status: 500 }); }
}
