import type { SampleQuestion, BenchmarkResult, BenchmarkSummary, StreamChunk } from '@/types';

const BENCHMARK_STORAGE_KEY = 'gastric-cancer-benchmark';

export function getBenchmarkResults(): BenchmarkSummary | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(BENCHMARK_STORAGE_KEY);
  if (!stored) return null;
  try { return JSON.parse(stored); } catch { return null; }
}

export function saveBenchmarkResults(summary: BenchmarkSummary): void {
  localStorage.setItem(BENCHMARK_STORAGE_KEY, JSON.stringify(summary));
}

export function clearBenchmarkResults(): void {
  localStorage.removeItem(BENCHMARK_STORAGE_KEY);
}

export function scoreAnswer(answer: string, keyPhrases: string[]): boolean {
  const lower = answer.toLowerCase();
  const matched = keyPhrases.filter((phrase) => lower.includes(phrase.toLowerCase()));
  return matched.length >= Math.ceil(keyPhrases.length * 0.7);
}

export function countCitations(text: string): number {
  const matches = text.match(/\[\d+\]/g);
  return matches ? new Set(matches).size : 0;
}

async function queryChat(
  question: string,
  ragEnabled: boolean,
  model: string,
  signal?: AbortSignal,
): Promise<{ answer: string; timeMs: number }> {
  const start = performance.now();
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: question,
      role: 'researcher',
      mode: 'clinical',
      ragEnabled,
      model: model || undefined,
    }),
    signal,
  });

  if (!res.ok || !res.body) throw new Error(`Chat API error: ${res.status}`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let answer = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';
    for (const event of events) {
      const dataLine = event.split('\n').find((l) => l.startsWith('data: '));
      if (!dataLine) continue;
      try {
        const chunk = JSON.parse(dataLine.slice(6)) as StreamChunk;
        if (chunk.type === 'text' && chunk.content) answer += chunk.content;
      } catch { /* skip malformed */ }
    }
  }

  return { answer, timeMs: performance.now() - start };
}

export interface BenchmarkProgress {
  current: number;
  total: number;
  currentQuestion: string;
}

export async function runBenchmark(
  questions: SampleQuestion[],
  model: string,
  onProgress: (progress: BenchmarkProgress) => void,
  signal?: AbortSignal,
): Promise<BenchmarkSummary> {
  const results: BenchmarkResult[] = [];
  const BATCH_SIZE = 2;
  const DELAY_MS = 500;

  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    const batch = questions.slice(i, i + BATCH_SIZE);

    const batchResults = await Promise.all(
      batch.map(async (q, batchIdx) => {
        onProgress({ current: i + batchIdx + 1, total: questions.length, currentQuestion: q.question });

        let ragResult = { answer: '', timeMs: 0 };
        let nonRagResult = { answer: '', timeMs: 0 };

        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            [ragResult, nonRagResult] = await Promise.all([
              queryChat(q.question, true, model, signal),
              queryChat(q.question, false, model, signal),
            ]);
            break;
          } catch (err) {
            if (signal?.aborted) throw err;
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
            } else {
              console.error(`Failed question ${q.id} after 3 attempts:`, err);
            }
          }
        }

        return {
          questionId: q.id,
          question: q.question,
          topic: q.topic,
          ragCorrect: scoreAnswer(ragResult.answer, q.keyPhrases),
          nonRagCorrect: scoreAnswer(nonRagResult.answer, q.keyPhrases),
          ragTime: Math.round(ragResult.timeMs),
          nonRagTime: Math.round(nonRagResult.timeMs),
          ragCitations: countCitations(ragResult.answer),
          ragAnswer: ragResult.answer,
          nonRagAnswer: nonRagResult.answer,
        } satisfies BenchmarkResult;
      }),
    );

    results.push(...batchResults);

    if (i + BATCH_SIZE < questions.length) {
      await new Promise((r) => setTimeout(r, DELAY_MS));
    }
  }

  const ragCorrectCount = results.filter((r) => r.ragCorrect).length;
  const nonRagCorrectCount = results.filter((r) => r.nonRagCorrect).length;
  const ragWithCitations = results.filter((r) => r.ragCitations > 0).length;

  const summary: BenchmarkSummary = {
    ragAccuracy: (ragCorrectCount / results.length) * 100,
    nonRagAccuracy: (nonRagCorrectCount / results.length) * 100,
    avgRagTime: results.reduce((sum, r) => sum + r.ragTime, 0) / results.length,
    avgNonRagTime: results.reduce((sum, r) => sum + r.nonRagTime, 0) / results.length,
    citationCoverage: (ragWithCitations / results.length) * 100,
    results,
    model,
    completedAt: new Date().toISOString(),
  };

  saveBenchmarkResults(summary);
  return summary;
}
