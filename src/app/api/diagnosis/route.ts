import { NextRequest } from 'next/server';
import { queryDocuments } from '@/lib/chroma';
import { embedText, generateDiagnosis, rerankChunks } from '@/lib/gemini';
import { requireApiSession } from '@/lib/auth/api';
import { buildCitationContext, buildSystemPrompt, extractCitationsFromChunks } from '@/lib/prompts';
import type {
  Citation,
  DiagnosisAssessment,
  DiagnosisDifferential,
  DiagnosisRequest,
  DiagnosisTestRecommendation,
  RankedChunk,
} from '@/types';

export const runtime = 'nodejs';

type DiagnosisModelShape = {
  clinicalSummary?: unknown;
  triage?: unknown;
  uncertaintyNote?: unknown;
  likelyStage?: unknown;
  differentials?: unknown;
  recommendedTests?: unknown;
  treatmentDirection?: unknown;
};

const GASTRIC_RELEVANCE_PATTERN =
  /\b(gastric|stomach|gastrect|adenocarcinoma|h\.\s*pylori|her2|tnm|ajcc|lymphadenectomy|jgca)\b/i;

function clampConfidence(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 50;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeStage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const lower = value.toLowerCase();
  if (lower.includes('stage iv') || lower.includes('stage 4')) return 'stage-iv';
  if (lower.includes('stage iii') || lower.includes('stage 3')) return 'stage-iii';
  if (lower.includes('stage ii') || lower.includes('stage 2')) return 'stage-ii';
  if (lower.includes('stage i') || lower.includes('stage 1')) return 'stage-i';
  return value.trim() || undefined;
}

function normalizeCitationIds(candidate: unknown, citations: Citation[]): number[] {
  const allowed = new Set(citations.map((citation) => citation.id));
  const values = Array.isArray(candidate) ? candidate : [];
  const normalized = values
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && allowed.has(value));

  if (normalized.length > 0) return [...new Set(normalized)];
  return citations.length > 0 ? [citations[0].id] : [];
}

function normalizeDifferentials(candidate: unknown, citations: Citation[]): DiagnosisDifferential[] {
  const values = Array.isArray(candidate) ? candidate : [];
  const normalized = values
    .map((value): DiagnosisDifferential | null => {
      if (!value || typeof value !== 'object') return null;
      const row = value as Record<string, unknown>;
      const diagnosis = typeof row.diagnosis === 'string' ? row.diagnosis.trim() : '';
      const rationale = typeof row.rationale === 'string' ? row.rationale.trim() : '';
      if (!diagnosis || !rationale) return null;

      return {
        diagnosis,
        confidence: clampConfidence(row.confidence),
        rationale,
        supportingCitationIds: normalizeCitationIds(row.supportingCitationIds, citations),
      };
    })
    .filter((row): row is DiagnosisDifferential => Boolean(row))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  if (normalized.length > 0) return normalized;

  return [
    {
      diagnosis: 'Insufficient evidence for reliable differential',
      confidence: 0,
      rationale: 'Retrieved context does not provide enough detail to generate a safe differential list.',
      supportingCitationIds: citations.length > 0 ? [citations[0].id] : [],
    },
  ];
}

function normalizeTests(candidate: unknown, citations: Citation[]): DiagnosisTestRecommendation[] {
  const values = Array.isArray(candidate) ? candidate : [];
  const normalized = values
    .map((value): DiagnosisTestRecommendation | null => {
      if (!value || typeof value !== 'object') return null;
      const row = value as Record<string, unknown>;
      const test = typeof row.test === 'string' ? row.test.trim() : '';
      const purpose = typeof row.purpose === 'string' ? row.purpose.trim() : '';
      const expectedFinding = typeof row.expectedFinding === 'string' ? row.expectedFinding.trim() : '';
      if (!test || !purpose || !expectedFinding) return null;

      const urgencyRaw = typeof row.urgency === 'string' ? row.urgency.toLowerCase() : 'routine';
      const urgency: 'urgent' | 'soon' | 'routine' =
        urgencyRaw === 'urgent' || urgencyRaw === 'soon' ? urgencyRaw : 'routine';

      return {
        test,
        purpose,
        urgency,
        expectedFinding,
        supportingCitationIds: normalizeCitationIds(row.supportingCitationIds, citations),
      };
    })
    .filter((row): row is DiagnosisTestRecommendation => Boolean(row))
    .slice(0, 6);

  if (normalized.length > 0) return normalized;

  return [
    {
      test: 'Focused guideline-concordant diagnostic workup',
      purpose: 'Gather missing findings needed to confirm or refute top differentials.',
      urgency: 'soon',
      expectedFinding: 'Results that narrow uncertainty and define stage or severity.',
      supportingCitationIds: citations.length > 0 ? [citations[0].id] : [],
    },
  ];
}

function extractJson(text: string): DiagnosisModelShape {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Diagnosis generator did not return JSON.');
  return JSON.parse(match[0]) as DiagnosisModelShape;
}

function normalizeAssessment(shape: DiagnosisModelShape, citations: Citation[]): DiagnosisAssessment {
  const triageRaw = typeof shape.triage === 'string' ? shape.triage.toLowerCase() : 'routine';
  const triage: DiagnosisAssessment['triage'] =
    triageRaw === 'emergency' || triageRaw === 'urgent' ? triageRaw : 'routine';

  return {
    clinicalSummary:
      typeof shape.clinicalSummary === 'string' && shape.clinicalSummary.trim()
        ? shape.clinicalSummary.trim()
        : 'Insufficient data for a reliable diagnostic summary.',
    triage,
    uncertaintyNote:
      typeof shape.uncertaintyNote === 'string' && shape.uncertaintyNote.trim()
        ? shape.uncertaintyNote.trim()
        : 'This is a support assessment and requires clinician confirmation.',
    likelyStage: normalizeStage(shape.likelyStage),
    differentials: normalizeDifferentials(shape.differentials, citations),
    recommendedTests: normalizeTests(shape.recommendedTests, citations),
    treatmentDirection:
      typeof shape.treatmentDirection === 'string' && shape.treatmentDirection.trim()
        ? shape.treatmentDirection.trim()
        : 'Use confirmatory testing and staging to select the treatment pathway.',
    citations,
  };
}

function buildPatientSummary(input: DiagnosisRequest): string {
  return [
    `Chief complaint: ${input.chiefComplaint}`,
    `Symptoms: ${input.symptoms}`,
    `Duration: ${input.duration}`,
    input.age ? `Age: ${input.age}` : null,
    input.sex ? `Sex: ${input.sex}` : null,
    input.comorbidities ? `Comorbidities: ${input.comorbidities}` : null,
    input.labs ? `Labs: ${input.labs}` : null,
    input.imaging ? `Imaging: ${input.imaging}` : null,
    input.additionalNotes ? `Additional notes: ${input.additionalNotes}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildRetrievalQuery(input: DiagnosisRequest): string {
  return `diagnosis differential workup staging treatment guidance\n${buildPatientSummary(input)}`;
}

function isGastricRelevantChunk(chunk: RankedChunk): boolean {
  const source = `${chunk.metadata.source} ${chunk.metadata.organization} ${chunk.metadata.section}`;
  const sourceLower = source.toLowerCase();
  const contentLower = chunk.content.toLowerCase();
  const hasCoreGastricSignal =
    GASTRIC_RELEVANCE_PATTERN.test(sourceLower) || GASTRIC_RELEVANCE_PATTERN.test(contentLower);
  const hasGuidelineGastricPair =
    (sourceLower.includes('nccn') || sourceLower.includes('esmo')) &&
    (sourceLower.includes('gastric') || contentLower.includes('gastric') || contentLower.includes('stomach'));

  return hasCoreGastricSignal || hasGuidelineGastricPair;
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  try {
    const input = (await request.json()) as DiagnosisRequest;

    if (!input?.chiefComplaint?.trim() || !input?.symptoms?.trim() || !input?.duration?.trim()) {
      return Response.json(
        { error: 'chiefComplaint, symptoms, and duration are required.' },
        { status: 400 },
      );
    }

    const retrievalQuery = buildRetrievalQuery(input);
    const embedding = await embedText(retrievalQuery);
    const chunks = await queryDocuments(embedding, 20);

    if (chunks.length === 0) {
      return Response.json(
        { error: 'No cited source material found to build a diagnosis assessment.' },
        { status: 404 },
      );
    }

    let rankedChunks: RankedChunk[];
    try {
      const scores = await rerankChunks(
        retrievalQuery,
        chunks.map((chunk) => ({ id: chunk.id, content: chunk.content })),
      );

      rankedChunks = chunks
        .map((chunk) => ({
          ...chunk,
          score: scores.find((score) => score.id === chunk.id)?.score ?? 5,
        }))
        .filter((chunk) => chunk.score >= 4)
        .sort((a, b) => b.score - a.score)
        .slice(0, 12);
    } catch {
      rankedChunks = chunks.map((chunk) => ({ ...chunk, score: 5 })).slice(0, 12);
    }

    const gastricRanked = rankedChunks.filter(isGastricRelevantChunk).slice(0, 8);
    if (gastricRanked.length === 0) {
      return Response.json(
        {
          error:
            'Retrieved context is not relevant to gastric cancer diagnosis. Upload or ingest gastric guideline sources, then retry.',
        },
        { status: 422 },
      );
    }

    const context = buildCitationContext(gastricRanked);
    const citations = extractCitationsFromChunks(gastricRanked);
    const systemPrompt = `${buildSystemPrompt(input.role, input.mode)}

You are now producing a structured diagnosis support assessment.
- This is decision support, not a definitive diagnosis.
- Keep output clinically clear, risk-aware, and citation-grounded.
- Always include uncertainty and what needs confirmation.`;

    const raw = await generateDiagnosis(systemPrompt, context, buildPatientSummary(input), input.model);
    const parsed = extractJson(raw);
    const assessment = normalizeAssessment(parsed, citations);

    return Response.json(assessment);
  } catch (error) {
    console.error('Diagnosis assessment failed:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to generate diagnosis assessment.' },
      { status: 500 },
    );
  }
}
