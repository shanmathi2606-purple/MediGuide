import { embedText, streamChat, rerankChunks } from './gemini';
import { queryDocuments } from './chroma';
import { buildSystemPrompt, buildCitationContext, extractCitationsFromChunks } from './prompts';
import type { UserRole, ContentMode, Citation, RankedChunk } from '@/types';

export interface RAGStreamResult {
  stream: AsyncGenerator<string>;
  citations: Citation[];
}

export async function ragQuery(
  question: string,
  role: UserRole,
  mode: ContentMode,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
  sourceFilter?: string,
): Promise<RAGStreamResult> {
  const queryEmbedding = await embedText(question);
  const filters = sourceFilter ? { source: sourceFilter } : undefined;
  const chunks = await queryDocuments(queryEmbedding, 8, filters);

  if (chunks.length === 0) {
    async function* emptyStream() {
      yield "I couldn't find relevant information in the clinical guidelines to answer your question. Please try rephrasing or ask about a specific aspect of gastric cancer diagnosis or treatment.";
    }
    return { stream: emptyStream(), citations: [] };
  }

  const scores = await rerankChunks(
    question,
    chunks.map((c) => ({ id: c.id, content: c.content })),
  );

  const rankedChunks: RankedChunk[] = chunks
    .map((chunk) => ({
      ...chunk,
      score: scores.find((s) => s.id === chunk.id)?.score ?? 5,
    }))
    .filter((c) => c.score >= 5)
    .sort((a, b) => b.score - a.score);

  if (rankedChunks.length === 0) {
    async function* lowRelevanceStream() {
      yield "The available guidelines don't contain sufficiently relevant information to answer this specific question confidently. Please try asking about a different aspect of gastric cancer management.";
    }
    return { stream: lowRelevanceStream(), citations: [] };
  }

  const systemPrompt = buildSystemPrompt(role, mode);
  const context = buildCitationContext(rankedChunks);
  const citations = extractCitationsFromChunks(rankedChunks);
  const stream = streamChat(systemPrompt, question, context, conversationHistory);
  return { stream, citations };
}
