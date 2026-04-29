import { queryDocuments } from '@/lib/chroma';
import { embedText, rerankChunks } from '@/lib/gemini';
import { buildSourceNeedles, normalizeSourceText } from '@/lib/guideline-sources';
import { normalizeSpecialty } from '@/lib/specialties';
import type { RankedChunk, Specialty } from '@/types';

const STOPWORDS = new Set([
  'what', 'when', 'where', 'which', 'would', 'could', 'should', 'their', 'there', 'about', 'after', 'before',
  'with', 'from', 'into', 'have', 'has', 'were', 'been', 'this', 'that', 'these', 'those', 'they', 'them',
  'then', 'than', 'also', 'only', 'just', 'very', 'more', 'most', 'some', 'such', 'over', 'under', 'your',
  'ours', 'ourselves', 'please', 'help', 'need', 'want',
]);

const BROAD_MEDICAL_TERMS = new Set([
  'fever', 'pain', 'medical', 'guideline', 'guidelines', 'treatment', 'treatments',
  'management', 'monitoring', 'care', 'symptom', 'symptoms', 'diagnosis', 'clinical',
  'home', 'urgent', 'routine', 'patient', 'patients', 'adults', 'adult', 'children',
  'child', 'under', 'years', 'recommended', 'recommendation', 'best',
]);

export interface RetrievalHints {
  organizations: string[];
  sourceNeedles: string[];
  guidelineCodes: string[];
}

export interface RetrieveGroundedChunksOptions {
  query: string;
  specialty?: Specialty;
  sourceFilter?: string;
  sourceAliases?: string[];
  topK?: number;
  maxCandidates?: number;
  minScore?: number;
  strictSourceMatch?: boolean;
  requireSpecificEntityOverlap?: boolean;
}

export function extractRetrievalHints(question: string): RetrievalHints {
  const lower = question.toLowerCase();
  const organizations = new Set<string>();
  const sourceNeedles = new Set<string>();
  const guidelineCodes = new Set<string>();

  if (/\bnice\b/.test(lower) || /\b(htg|ng)\s*\d{2,4}\b/.test(lower)) {
    organizations.add('NICE');
  }
  if (/\bnccn\b/.test(lower)) organizations.add('NCCN');
  if (/\besmo\b/.test(lower)) organizations.add('ESMO');
  if (/\bajcc\b/.test(lower)) organizations.add('AJCC');
  if (/\bwho\b/.test(lower) || /\biarc\b/.test(lower)) organizations.add('WHO');

  const codeMatches = lower.match(/\b(?:htg|ng)\s*\d{2,4}\b/g) ?? [];
  for (const rawCode of codeMatches) {
    const normalizedCode = rawCode.replace(/\s+/g, '');
    const digits = normalizedCode.replace(/\D/g, '');
    guidelineCodes.add(normalizedCode);
    sourceNeedles.add(normalizedCode);
    if (digits.length >= 2) sourceNeedles.add(digits);
  }

  return {
    organizations: [...organizations],
    sourceNeedles: [...sourceNeedles],
    guidelineCodes: [...guidelineCodes],
  };
}

function normalizeForMatch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function extractSignalTerms(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .split(/[^a-z0-9]+/g)
        .filter((token) => token.length >= 4 && !STOPWORDS.has(token)),
    ),
  );
}

function hasQueryOverlap(question: string, chunk: RankedChunk): boolean {
  const terms = extractSignalTerms(question);
  if (terms.length === 0) return true;
  const haystack = `${chunk.metadata.source} ${chunk.metadata.organization} ${chunk.metadata.section} ${chunk.content}`.toLowerCase();
  return terms.some((term) => haystack.includes(term));
}

function queryOverlapCount(question: string, chunk: RankedChunk): number {
  const terms = extractSignalTerms(question);
  if (terms.length === 0) return 0;
  const haystack = `${chunk.metadata.source} ${chunk.metadata.organization} ${chunk.metadata.section} ${chunk.content}`.toLowerCase();
  return terms.reduce((count, term) => (haystack.includes(term) ? count + 1 : count), 0);
}

function hasSpecificEntityOverlap(question: string, chunk: RankedChunk): boolean {
  const terms = extractSignalTerms(question);
  const specificTerms = terms.filter((term) => !BROAD_MEDICAL_TERMS.has(term));
  if (specificTerms.length === 0) return true;

  const haystack = `${chunk.metadata.source} ${chunk.metadata.organization} ${chunk.metadata.section} ${chunk.content}`.toLowerCase();
  return specificTerms.some((term) => haystack.includes(term));
}

function chunkMatchesGuidelineCodes(chunk: RankedChunk, guidelineCodes: string[]): boolean {
  if (guidelineCodes.length === 0) return true;
  const haystack = normalizeForMatch(
    `${chunk.metadata.source} ${chunk.metadata.organization} ${chunk.metadata.section} ${chunk.content.slice(0, 700)}`,
  );
  return guidelineCodes.some((code) => haystack.includes(normalizeForMatch(code)));
}

function keepTopSources(chunks: RankedChunk[], maxSources = 3): RankedChunk[] {
  if (chunks.length <= 1) return chunks;

  const scoreBySource = new Map<string, number>();
  for (const chunk of chunks) {
    const key = chunk.metadata.source || chunk.metadata.organization || 'unknown';
    scoreBySource.set(key, (scoreBySource.get(key) ?? 0) + chunk.score);
  }

  const allowedSources = new Set(
    [...scoreBySource.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxSources)
      .map(([source]) => source),
  );

  return chunks.filter((chunk) => allowedSources.has(chunk.metadata.source || chunk.metadata.organization || 'unknown'));
}

function matchesSourceNeedles(chunk: RankedChunk, needles: string[]): boolean {
  if (needles.length === 0) return true;
  const sourceText = normalizeSourceText(`${chunk.metadata.source} ${chunk.metadata.organization}`);
  return needles.some((needle) => sourceText.includes(normalizeSourceText(needle)));
}

function applyAdaptiveScoreBand(chunks: RankedChunk[], minScore: number): RankedChunk[] {
  if (chunks.length === 0) return [];
  const topScore = chunks[0].score;
  const bandFloor = Math.max(minScore, topScore - 2.5);
  const banded = chunks.filter((chunk) => chunk.score >= bandFloor);
  return banded.length > 0 ? banded : chunks.filter((chunk) => chunk.score >= minScore);
}

export async function retrieveGroundedChunks(options: RetrieveGroundedChunksOptions): Promise<RankedChunk[]> {
  const {
    query,
    specialty: specialtyInput,
    sourceFilter,
    sourceAliases = [],
    topK = 8,
    maxCandidates = 24,
    minScore = 4,
    strictSourceMatch = false,
    requireSpecificEntityOverlap = true,
  } = options;

  const specialty = specialtyInput ? normalizeSpecialty(specialtyInput) : undefined;
  const hints = extractRetrievalHints(query);
  const embedding = await embedText(query);
  const merged = new Map<string, Awaited<ReturnType<typeof queryDocuments>>[number]>();
  const addUnique = (chunks: Awaited<ReturnType<typeof queryDocuments>>) => {
    for (const chunk of chunks) {
      if (!merged.has(chunk.id)) merged.set(chunk.id, chunk);
    }
  };

  const normalizedAliases = sourceAliases.length > 0 ? sourceAliases : (sourceFilter ? [sourceFilter] : []);

  if (normalizedAliases.length > 0) {
    for (const alias of normalizedAliases) {
      addUnique(await queryDocuments(embedding, maxCandidates, specialty ? { source: alias, specialty } : { source: alias }));
      if (merged.size < maxCandidates && specialty) {
        // Backward compatibility for old chunks that have no specialty metadata.
        addUnique(await queryDocuments(embedding, maxCandidates, { source: alias }));
      }
      if (merged.size >= maxCandidates) break;
    }
  } else {
    const filters = {
      ...(sourceFilter ? { source: sourceFilter } : {}),
      ...(specialty ? { specialty } : {}),
    };
    addUnique(await queryDocuments(embedding, maxCandidates, Object.keys(filters).length > 0 ? filters : undefined));
    if (merged.size === 0 && specialty) {
      // Backward compatibility fallback.
      addUnique(await queryDocuments(embedding, maxCandidates, sourceFilter ? { source: sourceFilter } : undefined));
    }

    if (hints.organizations.length > 0) {
      for (const organization of hints.organizations) {
        addUnique(
          await queryDocuments(
            embedding,
            Math.max(8, Math.floor(maxCandidates / 2)),
            specialty ? { organization, specialty } : { organization },
          ),
        );
      }
    }
  }

  const aliasNeedles = normalizedAliases.flatMap((alias) => buildSourceNeedles(alias));
  const strictSourceNeedles = strictSourceMatch ? [...new Set(aliasNeedles)] : [];
  const allSourceNeedles = strictSourceMatch
    ? strictSourceNeedles
    : [...new Set([...hints.sourceNeedles, ...aliasNeedles])];

  if (merged.size === 0 || (strictSourceMatch && strictSourceNeedles.length > 0)) {
    // Optional broad pass that still gets filtered by needles, used for alias reconciliation.
    const broad = await queryDocuments(embedding, 80, specialty ? { specialty } : undefined);
    for (const chunk of broad) {
      const ranked: RankedChunk = { ...chunk, score: 0 };
      if (!matchesSourceNeedles(ranked, allSourceNeedles)) continue;
      if (!merged.has(chunk.id)) merged.set(chunk.id, chunk);
      if (merged.size >= Math.max(maxCandidates, topK * 3)) break;
    }
  }

  if (merged.size === 0) return [];

  const candidates = [...merged.values()].slice(0, Math.max(maxCandidates, topK * 3));
  const scores = await rerankChunks(
    query,
    candidates.map((chunk) => ({ id: chunk.id, content: chunk.content })),
  );

  const scoredChunks: RankedChunk[] = candidates
    .map((chunk) => ({
      ...chunk,
      score: scores.find((score) => score.id === chunk.id)?.score ?? 5,
    }))
    .sort((a, b) => b.score - a.score);

  let ranked = scoredChunks
    .filter((chunk) => chunk.score >= minScore)
    .filter((chunk) => hasQueryOverlap(query, chunk))
    .filter((chunk) => (requireSpecificEntityOverlap ? hasSpecificEntityOverlap(query, chunk) : true))
    .sort((a, b) => b.score - a.score);

  if (strictSourceMatch && strictSourceNeedles.length > 0) {
    ranked = ranked.filter((chunk) => matchesSourceNeedles(chunk, strictSourceNeedles));
  }

  const shouldApplyGuidelineCodeFilter = hints.guidelineCodes.length > 0
    && !(strictSourceMatch && normalizedAliases.length > 0);

  if (shouldApplyGuidelineCodeFilter) {
    ranked = ranked.filter((chunk) => chunkMatchesGuidelineCodes(chunk, hints.guidelineCodes));
  }

  ranked = applyAdaptiveScoreBand(ranked, minScore);

  // Guardrail for broad/ambiguous queries: keep only chunks with non-trivial lexical overlap
  // unless they are very high confidence rerank hits.
  const filteredByOverlap = ranked.filter((chunk) => {
    const overlap = queryOverlapCount(query, chunk);
    return overlap >= 1 || chunk.score >= 8;
  });
  if (filteredByOverlap.length > 0) ranked = filteredByOverlap;

  if (ranked.length === 0 && strictSourceMatch && strictSourceNeedles.length > 0) {
    ranked = scoredChunks
      .filter((chunk) => chunk.score >= 3)
      .filter((chunk) => matchesSourceNeedles(chunk, strictSourceNeedles))
      .slice(0, topK);
  }

  return keepTopSources(ranked).slice(0, topK);
}
