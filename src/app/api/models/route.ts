export const runtime = 'nodejs';

const FALLBACK_MODELS = [
  { id: 'openai/gpt-oss-20b:free', name: 'OpenAI GPT-OSS 20B', contextLength: 131072 },
  { id: 'arcee-ai/trinity-mini:free', name: 'Arcee Trinity Mini', contextLength: 8192 },
  { id: 'meta-llama/llama-3.1-8b-instruct:free', name: 'Llama 3.1 8B', contextLength: 131072 },
  { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B', contextLength: 32768 },
  { id: 'google/gemma-2-9b-it:free', name: 'Gemma 2 9B', contextLength: 8192 },
  { id: 'qwen/qwen-2.5-7b-instruct:free', name: 'Qwen 2.5 7B', contextLength: 32768 },
];

interface CachedModels {
  models: typeof FALLBACK_MODELS;
  fetchedAt: number;
}

let cache: CachedModels | null = null;
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

export async function GET() {
  // Return cache if fresh
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL) {
    return Response.json({ models: cache.models, cached: true });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://openrouter.ai/api/v1/models', {
      headers: {
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'MediGuide AI',
      },
      signal: controller.signal,
      cache: 'no-store',
    }).finally(() => clearTimeout(timeout));

    if (!res.ok) throw new Error(`OpenRouter API error: ${res.status}`);

    const data = await res.json();
    const freeModels = (data.data || [])
      .filter((m: { id: string }) => m.id.endsWith(':free'))
      .map((m: { id: string; name: string; context_length?: number }) => ({
        id: m.id,
        name: m.name || m.id.split('/').pop()?.replace(':free', '') || m.id,
        contextLength: m.context_length || 8192,
      }))
      .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));

    const models = freeModels.length > 0 ? freeModels : FALLBACK_MODELS;
    cache = { models, fetchedAt: Date.now() };

    return Response.json({ models, cached: false });
  } catch (err) {
    console.error('Failed to fetch models from OpenRouter:', err);
    return Response.json({ models: FALLBACK_MODELS, cached: false, fallback: true });
  }
}
