import type { SampleQuestion, BenchmarkResult, BenchmarkSummary, StreamChunk } from '@/types';

const BENCHMARK_STORAGE_KEY = 'gastric-cancer-benchmark';

// ── NLP scoring helpers ──────────────────────────────────────────────────────

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
}

function getNgrams(tokens: string[], n: number): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i <= tokens.length - n; i++) {
    const gram = tokens.slice(i, i + n).join(' ');
    map.set(gram, (map.get(gram) ?? 0) + 1);
  }
  return map;
}

function modifiedPrecision(hyp: string[], ref: string[], n: number): number {
  const hypGrams = getNgrams(hyp, n);
  const refGrams = getNgrams(ref, n);
  let clip = 0, total = 0;
  for (const [gram, cnt] of hypGrams) {
    total += cnt;
    clip += Math.min(cnt, refGrams.get(gram) ?? 0);
  }
  return total === 0 ? 0 : clip / total;
}

export function computeBLEU(hypothesis: string, reference: string): number {
  const hyp = tokenize(hypothesis);
  const ref = tokenize(reference);
  if (hyp.length === 0 || ref.length === 0) return 0;
  const bp = hyp.length >= ref.length ? 1 : Math.exp(1 - ref.length / hyp.length);
  const maxN = Math.min(4, hyp.length, ref.length);
  const logPrecs: number[] = [];
  for (let n = 1; n <= maxN; n++) {
    const p = modifiedPrecision(hyp, ref, n);
    if (p === 0) return 0;
    logPrecs.push(Math.log(p));
  }
  if (logPrecs.length === 0) return 0;
  return bp * Math.exp(logPrecs.reduce((a, b) => a + b, 0) / logPrecs.length);
}

export function computePrecisionRecall(hypothesis: string, reference: string): { precision: number; recall: number } {
  const hypSet = new Set(tokenize(hypothesis));
  const refSet = new Set(tokenize(reference));
  if (hypSet.size === 0 || refSet.size === 0) return { precision: 0, recall: 0 };
  const intersection = [...hypSet].filter((t) => refSet.has(t)).length;
  return { precision: intersection / hypSet.size, recall: intersection / refSet.size };
}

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
  onResult?: (result: BenchmarkResult) => void,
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

        const reference = q.reference_answer ?? q.keyPhrases.join(' ');
        const { precision: ragPrecision, recall: ragRecall } = computePrecisionRecall(ragResult.answer, reference);
        const { precision: nonRagPrecision, recall: nonRagRecall } = computePrecisionRecall(nonRagResult.answer, reference);
        const result: BenchmarkResult = {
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
          ragBleu: computeBLEU(ragResult.answer, reference),
          nonRagBleu: computeBLEU(nonRagResult.answer, reference),
          ragPrecision,
          nonRagPrecision,
          ragRecall,
          nonRagRecall,
        };
        onResult?.(result);
        return result;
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

  const n = results.length;
  const summary: BenchmarkSummary = {
    ragAccuracy: (ragCorrectCount / n) * 100,
    nonRagAccuracy: (nonRagCorrectCount / n) * 100,
    avgRagTime: results.reduce((sum, r) => sum + r.ragTime, 0) / n,
    avgNonRagTime: results.reduce((sum, r) => sum + r.nonRagTime, 0) / n,
    citationCoverage: (ragWithCitations / n) * 100,
    avgRagBleu: (results.reduce((sum, r) => sum + r.ragBleu, 0) / n) * 100,
    avgNonRagBleu: (results.reduce((sum, r) => sum + r.nonRagBleu, 0) / n) * 100,
    avgRagPrecision: (results.reduce((sum, r) => sum + r.ragPrecision, 0) / n) * 100,
    avgNonRagPrecision: (results.reduce((sum, r) => sum + r.nonRagPrecision, 0) / n) * 100,
    avgRagRecall: (results.reduce((sum, r) => sum + r.ragRecall, 0) / n) * 100,
    avgNonRagRecall: (results.reduce((sum, r) => sum + r.nonRagRecall, 0) / n) * 100,
    results,
    model,
    completedAt: new Date().toISOString(),
  };

  saveBenchmarkResults(summary);
  return summary;
}
