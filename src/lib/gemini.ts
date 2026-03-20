import { GoogleGenerativeAI } from '@google/generative-ai';
import { withRetry, timeoutError } from './errors';
import { withRateLimit } from './rate-limiter';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);

const chatModel = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
const embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' });

export async function embedText(text: string): Promise<number[]> {
  return withRateLimit(() => withRetry(async () => {
    const result = await embeddingModel.embedContent(text);
    return result.embedding.values;
  }, 3));
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const batchSize = 100;
  const allEmbeddings: number[][] = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const embeddings = await Promise.all(batch.map((t) => embedText(t)));
    allEmbeddings.push(...embeddings);
  }
  return allEmbeddings;
}

export async function* streamChat(
  systemPrompt: string,
  userMessage: string,
  context: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
): AsyncGenerator<string> {
  const historyBlock = conversationHistory.length
    ? `\n\n--- Conversation History ---\n${conversationHistory
        .map((entry) => `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.content}`)
        .join('\n')}\n--- End Conversation History ---`
    : '';
  const fullPrompt = `${systemPrompt}\n\n--- Context ---\n${context}\n--- End Context ---${historyBlock}\n\nQuestion: ${userMessage}`;

  const result = await withRetry(async () => {
    return chatModel.generateContentStream(fullPrompt);
  }, 3);

  const timeoutMs = 30000;
  const startTime = Date.now();

  for await (const chunk of result.stream) {
    if (Date.now() - startTime > timeoutMs) {
      throw timeoutError();
    }
    const text = chunk.text();
    if (text) yield text;
  }
}

export async function generateComparison(
  systemPrompt: string,
  contextA: string,
  contextB: string,
  topic: string,
  sourceA: string,
  sourceB: string,
): Promise<string> {
  const prompt = `${systemPrompt}

Compare the following two guideline sources on the topic of "${topic}".

--- Source A: ${sourceA} ---
${contextA}

--- Source B: ${sourceB} ---
${contextB}

Generate a structured comparison as a markdown table with columns: Aspect, ${sourceA}, ${sourceB}, Agreement (Agree/Differ/Partial).
Include citation numbers [A1], [A2] for Source A and [B1], [B2] for Source B.`;

  const result = await withRetry(async () => {
    return chatModel.generateContent(prompt);
  }, 3);

  return result.response.text();
}

export async function rerankChunks(
  query: string,
  chunks: { id: string; content: string }[],
): Promise<{ id: string; score: number }[]> {
  const prompt = `Rate each document chunk's relevance to the query on a scale of 0-10.
Query: "${query}"

${chunks.map((c, i) => `Chunk ${i}: ${c.content.slice(0, 300)}`).join('\n\n')}

Respond with ONLY a JSON array of objects: [{"index": 0, "score": 7}, ...]`;

  const result = await withRetry(async () => {
    return chatModel.generateContent(prompt);
  }, 3);

  const text = result.response.text();
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) return chunks.map((c) => ({ id: c.id, score: 5 }));

  try {
    const scores: { index: number; score: number }[] = JSON.parse(jsonMatch[0]);
    return scores.map((s) => ({
      id: chunks[s.index]?.id ?? '',
      score: s.score,
    })).filter((s) => s.id);
  } catch {
    return chunks.map((c) => ({ id: c.id, score: 5 }));
  }
}
