import { GoogleGenerativeAI } from '@google/generative-ai';
import { withRetry, timeoutError } from './errors';
import { withRateLimit } from './rate-limiter';

// ── Embeddings: Google (free tier, separate quota) ──

let _genAI: GoogleGenerativeAI | null = null;
let _embeddingModel: ReturnType<GoogleGenerativeAI['getGenerativeModel']> | null = null;

function getGoogleApiKey(): string {
  const key = process.env.GOOGLE_API_KEY?.trim();
  if (!key) {
    throw new Error('GOOGLE_API_KEY is missing. Set it in .env or .env.local.');
  }
  return key;
}

function getEmbeddingModel() {
  if (!_embeddingModel) {
    const key = getGoogleApiKey();
    _genAI = new GoogleGenerativeAI(key);
    _embeddingModel = _genAI.getGenerativeModel({ model: process.env.GEMINI_EMBED_MODEL?.trim() || 'gemini-embedding-001' });
  }
  return _embeddingModel;
}

export async function embedText(text: string): Promise<number[]> {
  return withRateLimit(() => withRetry(async () => {
    const result = await getEmbeddingModel().embedContent(text);
    const values = result.embedding?.values;
    if (!values?.length) {
      throw new Error('Embedding API returned no vector values.');
    }
    return values;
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

// ── Chat & Generation: OpenRouter ──

function getOpenRouterApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) {
    throw new Error('OPENROUTER_API_KEY is missing. Set it in .env or .env.local.');
  }
  return key;
}

const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';
// const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL?.trim() || 'arcee-ai/trinity-large-preview:free';
const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL?.trim() || 'openai/gpt-oss-20b:free';

function providerBlocksSystemInstruction(errorText: string): boolean {
  return errorText.includes('Developer instruction is not enabled');
}

function parseOpenRouterErrorMessage(status: number, errorText: string): string {
  if (status === 429) {
    return 'This model is temporarily rate-limited. Please select another model and try again.';
  }

  if (status === 401 || status === 403) {
    return 'Model provider authentication failed. Check your API key and provider access.';
  }

  if (status >= 500) {
    return 'Model provider is temporarily unavailable. Please retry in a moment.';
  }

  try {
    const parsed = JSON.parse(errorText) as {
      error?: { message?: string; metadata?: { raw?: string } };
    };
    const message = parsed.error?.message || parsed.error?.metadata?.raw;
    if (message?.trim()) return message.trim();
  } catch {
    // ignore JSON parse failures and use fallback
  }

  return `OpenRouter request failed (${status}).`;
}

function collapseSystemToUser(messages: { role: string; content: string }[]): { role: string; content: string }[] {
  const systemMessages = messages.filter((m) => m.role === 'system');
  if (systemMessages.length === 0) return messages;

  const systemText = systemMessages.map((m) => m.content).join('\n\n');
  const withoutSystem = messages.filter((m) => m.role !== 'system');
  const firstUserIndex = withoutSystem.findIndex((m) => m.role === 'user');

  if (firstUserIndex === -1) {
    return [{ role: 'user', content: `Instruction:\n${systemText}` }, ...withoutSystem];
  }

  const merged = [...withoutSystem];
  merged[firstUserIndex] = {
    ...merged[firstUserIndex],
    content: `Instruction:\n${systemText}\n\nUser request:\n${merged[firstUserIndex].content}`,
  };
  return merged;
}

async function openRouterChat(
  messages: { role: string; content: string }[],
  stream: false,
  model?: string,
): Promise<string>;
async function openRouterChat(
  messages: { role: string; content: string }[],
  stream: true,
  model?: string,
): Promise<ReadableStream<Uint8Array>>;
async function openRouterChat(
  messages: { role: string; content: string }[],
  stream: boolean,
  model?: string,
): Promise<string | ReadableStream<Uint8Array>> {
  const headers = {
    'Authorization': `Bearer ${getOpenRouterApiKey()}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'http://localhost:3000',
    'X-Title': 'GastroGuide AI',
  };
  const selectedModel = model || CHAT_MODEL;
  let payloadMessages = messages;

  let res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model: selectedModel, messages: payloadMessages, stream }),
  });

  if (!res.ok) {
    let err = await res.text();
    if (providerBlocksSystemInstruction(err) && payloadMessages.some((m) => m.role === 'system')) {
      payloadMessages = collapseSystemToUser(payloadMessages);
      res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model: selectedModel, messages: payloadMessages, stream }),
      });
      if (!res.ok) {
        err = await res.text();
      }
    }
    if (!res.ok) {
      throw new Error(parseOpenRouterErrorMessage(res.status, err));
    }
  }

  if (stream) {
    if (!res.body) throw new Error('No response body for stream');
    return res.body;
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

export async function* streamChat(
  systemPrompt: string,
  userMessage: string,
  context: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
  model?: string,
): AsyncGenerator<string> {
  const messages: { role: string; content: string }[] = [
    { role: 'system', content: `${systemPrompt}\n\n--- Context ---\n${context}\n--- End Context ---` },
    ...conversationHistory.map((entry) => ({ role: entry.role, content: entry.content })),
    { role: 'user', content: userMessage },
  ];

  const body = await withRetry(async () => {
    return openRouterChat(messages, true, model);
  }, 3);

  const reader = body.getReader();
  const decoder = new TextDecoder();
  const timeoutMs = 60000;
  const startTime = Date.now();
  let buffer = '';

  try {
    while (true) {
      if (Date.now() - startTime > timeoutMs) {
        throw timeoutError();
      }

      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const payload = trimmed.slice(6);
        if (payload === '[DONE]') return;

        try {
          const parsed = JSON.parse(payload);
          const text = parsed.choices?.[0]?.delta?.content;
          if (text) yield text;
        } catch {
          // skip malformed chunks
        }
      }
    }
  } finally {
    reader.releaseLock();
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
  const prompt = `Compare the following two guideline sources on the topic of "${topic}".

--- Source A: ${sourceA} ---
${contextA}

--- Source B: ${sourceB} ---
${contextB}

Generate a structured comparison as a markdown table with columns: Aspect, ${sourceA}, ${sourceB}, Agreement (Agree/Differ/Partial).
Include citation numbers [A1], [A2] for Source A and [B1], [B2] for Source B.`;

  return withRetry(async () => {
    return openRouterChat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      false,
    );
  }, 3);
}

export async function generatePathway(
  systemPrompt: string,
  context: string,
  stage: string,
  topic?: string,
  strategy?: string,
): Promise<string> {
  const prompt = `Build a gastric cancer treatment pathway as JSON.

Stage: ${stage}
Topic focus: ${topic || 'general stage management'}
Preferred strategy/source: ${strategy || 'none specified'}

Use ONLY the provided cited context.

Return ONLY valid JSON with this shape:
{
  "title": "string",
  "description": "string",
  "nodes": [
    {
      "id": "kebab-case-id",
      "label": "string",
      "description": "string",
      "type": "diagnosis|staging|surgery|chemotherapy|radiation|palliative|followup",
      "guidelineRef": "string",
      "citationIds": [1, 2]
    }
  ],
  "edges": [
    {
      "id": "edge-id",
      "source": "node-id",
      "target": "node-id",
      "label": "optional string"
    }
  ]
}

Rules:
- 4 to 7 nodes.
- Every node must have at least one citation id.
- Prefer a clinically logical sequence.
- If a chosen strategy/source is provided, bias the pathway toward that source where the context supports it.
- Do not invent citations or facts.`;

  return withRetry(async () => {
    return openRouterChat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `${prompt}\n\n--- Context ---\n${context}\n--- End Context ---` },
      ],
      false,
    );
  }, 3);
}

export async function generateDiagnosis(
  systemPrompt: string,
  context: string,
  patientSummary: string,
  model?: string,
): Promise<string> {
  const prompt = `Build a structured differential diagnosis assessment as JSON.

You must return ONLY valid JSON with this exact shape:
{
  "clinicalSummary": "string",
  "triage": "emergency|urgent|routine",
  "uncertaintyNote": "string",
  "likelyStage": "optional stage hint string",
  "differentials": [
    {
      "diagnosis": "string",
      "confidence": 0-100,
      "rationale": "string",
      "supportingCitationIds": [1, 2]
    }
  ],
  "recommendedTests": [
    {
      "test": "string",
      "purpose": "string",
      "urgency": "urgent|soon|routine",
      "expectedFinding": "string",
      "supportingCitationIds": [1, 2]
    }
  ],
  "treatmentDirection": "string"
}

Rules:
- Use ONLY the provided cited context.
- 3 to 5 differentials, sorted by confidence.
- Confidence values must be calibrated and not all equal.
- Every differential and test must include at least one citation id.
- Include safety-first triage.
- Do not invent facts or citations.
- No markdown, no prose outside JSON.`;

  return withRetry(async () => {
    return openRouterChat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `${prompt}\n\n--- Patient Summary ---\n${patientSummary}\n\n--- Context ---\n${context}\n--- End Context ---` },
      ],
      false,
      model,
    );
  }, 3);
}

export async function rerankChunks(
  query: string,
  chunks: { id: string; content: string }[],
): Promise<{ id: string; score: number }[]> {
  const prompt = `Rate each document chunk's relevance to the query on a scale of 0-10.
Query: "${query}"

${chunks.map((c, i) => `Chunk ${i}: ${c.content.slice(0, 300)}`).join('\n\n')}

Respond with ONLY a JSON array of objects: [{"index": 0, "score": 7}, ...]`;

  const text = await withRetry(async () => {
    return openRouterChat(
      [{ role: 'user', content: prompt }],
      false,
    );
  }, 3);

  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) return chunks.map((c) => ({ id: c.id, score: 5 }));

  try {
    const scores: { index: number; score: number }[] = JSON.parse(jsonMatch[0]);
    return scores
      .filter((s) => Number.isInteger(s.index) && s.index >= 0 && s.index < chunks.length)
      .map((s) => ({
        id: chunks[s.index].id,
        score: s.score,
      }));
  } catch {
    return chunks.map((c) => ({ id: c.id, score: 5 }));
  }
}
