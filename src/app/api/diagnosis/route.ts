import { NextRequest } from 'next/server';
import { generateDiagnosis } from '@/lib/gemini';
import { requireApiSession } from '@/lib/auth/api';
import { buildCitationContext, buildSystemPrompt, extractCitationsFromChunks } from '@/lib/prompts';
import { getSpecialtyConfig, normalizeSpecialty } from '@/lib/specialties';
import { retrieveGroundedChunks } from '@/lib/retrieval';
import type {
  Citation,
  DiagnosisAssessment,
  DiagnosisDifferential,
  DiagnosisRequest,
  DiagnosisTestRecommendation,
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

type PatientProfile = {
  age?: number;
  sex?: string;
  text: string;
  isChild: boolean;
  isAdult: boolean;
  likelyPregnancyContext: boolean;
};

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

function normalizeTextForCompare(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSet(value: string): Set<string> {
  return new Set(
    normalizeTextForCompare(value)
      .split(' ')
      .filter((token) => token.length >= 4),
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const value of a) {
    if (b.has(value)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function buildPatientProfile(input: DiagnosisRequest): PatientProfile {
  const text = [
    input.chiefComplaint,
    input.symptoms,
    input.additionalNotes ?? '',
    input.comorbidities ?? '',
    input.labs ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const age = typeof input.age === 'number' && Number.isFinite(input.age) ? input.age : undefined;
  const sex = (input.sex ?? '').toLowerCase();
  const likelyPregnancyContext =
    /(pregnan|postpartum|recently pregnant|antenatal|postnatal|gestation)/.test(text) ||
    /(pregnan|postpartum|recently pregnant|antenatal|postnatal|gestation)/.test(sex);

  return {
    age,
    sex,
    text,
    isChild: typeof age === 'number' ? age < 16 : false,
    isAdult: typeof age === 'number' ? age >= 16 : false,
    likelyPregnancyContext,
  };
}

function scoreCohortCompatibility(sourceText: string, profile: PatientProfile): number {
  const source = sourceText.toLowerCase();
  let score = 0;

  if (profile.isAdult && source.includes('under 16')) score -= 4;
  if (profile.isChild && source.includes('aged 16 or over')) score -= 4;
  if (profile.isAdult && source.includes('under 5')) score -= 5;

  const mentionsPregnancy = source.includes('pregnant') || source.includes('recently pregnant');
  if (!profile.likelyPregnancyContext && mentionsPregnancy) score -= 8;
  if (profile.likelyPregnancyContext && mentionsPregnancy) score += 4;

  if (profile.isAdult && source.includes('aged 16 or over')) score += 2;
  if (profile.isChild && source.includes('under 16')) score += 2;

  return score;
}

function prioritizeCohortRelevantChunks(chunks: RankedChunk[], input: DiagnosisRequest): RankedChunk[] {
  const profile = buildPatientProfile(input);
  return [...chunks].sort((a, b) => {
    const sourceA = `${a.metadata.source} ${a.metadata.section}`;
    const sourceB = `${b.metadata.source} ${b.metadata.section}`;
    const cohortA = scoreCohortCompatibility(sourceA, profile);
    const cohortB = scoreCohortCompatibility(sourceB, profile);
    if (cohortA !== cohortB) return cohortB - cohortA;
    return b.score - a.score;
  });
}

function dedupeDifferentials(rows: DiagnosisDifferential[]): DiagnosisDifferential[] {
  const deduped: DiagnosisDifferential[] = [];
  for (const row of rows) {
    const currentTokens = tokenSet(row.diagnosis);
    const duplicateIndex = deduped.findIndex((existing) => {
      const existingTokens = tokenSet(existing.diagnosis);
      const overlap = jaccard(currentTokens, existingTokens);
      const contains =
        normalizeTextForCompare(existing.diagnosis).includes(normalizeTextForCompare(row.diagnosis)) ||
        normalizeTextForCompare(row.diagnosis).includes(normalizeTextForCompare(existing.diagnosis));
      return overlap >= 0.6 || contains;
    });

    if (duplicateIndex === -1) {
      deduped.push(row);
      continue;
    }

    if (row.confidence > deduped[duplicateIndex].confidence) {
      deduped[duplicateIndex] = row;
    }
  }
  return deduped.slice(0, 5);
}

function inferEmergencyFromClinicalInput(input: DiagnosisRequest): boolean {
  const text = [input.chiefComplaint, input.symptoms, input.additionalNotes ?? '', input.labs ?? '']
    .join(' ')
    .toLowerCase();

  const hasAdultShockMarkers =
    /(hypotension|low blood pressure|bp\s*\d{2,3}\/\d{2,3}|confusion|altered mental|reduced urine|oliguria|rr\s*([2-9]\d))/i.test(
      text,
    );
  const hasPediatricRedFlags =
    /(mottled|ashen|blue skin|cap refill\s*[3-9]|drowsy|poor feeding|reduced wet diaper|non-blanching rash)/i.test(text);

  const highFever = /(39(\.\d+)?\s?c|40(\.\d+)?\s?c|high fever)/i.test(text);
  const age = typeof input.age === 'number' ? input.age : undefined;

  if (age !== undefined && age < 16) {
    return hasPediatricRedFlags || (highFever && /drowsy|poor feeding|reduced wet diaper/i.test(text));
  }
  return hasAdultShockMarkers;
}

function normalizeTriageWithSafety(input: DiagnosisRequest, triage: DiagnosisAssessment['triage']): DiagnosisAssessment['triage'] {
  if (inferEmergencyFromClinicalInput(input)) return 'emergency';
  return triage;
}

function sanitizeTreatmentDirection(input: DiagnosisRequest, value: string): string {
  let text = value;
  if (typeof input.age === 'number' && input.age >= 1) {
    text = text
      .replace(/for infants\s*<\s*3\s*months/gi, 'for age-appropriate pediatric pathways')
      .replace(/for infants younger than 3 months/gi, 'for age-appropriate pediatric pathways');
  }
  return text.replace(/\s+/g, ' ').trim();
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

  if (normalized.length > 0) return dedupeDifferentials(normalized);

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

function normalizeAssessment(input: DiagnosisRequest, shape: DiagnosisModelShape, citations: Citation[]): DiagnosisAssessment {
  const triageRaw = typeof shape.triage === 'string' ? shape.triage.toLowerCase() : 'routine';
  const triageBase: DiagnosisAssessment['triage'] =
    triageRaw === 'emergency' || triageRaw === 'urgent' ? triageRaw : 'routine';
  const triage = normalizeTriageWithSafety(input, triageBase);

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
        ? sanitizeTreatmentDirection(input, shape.treatmentDirection.trim())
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
  const specialty = normalizeSpecialty(input.specialty);
  const specialtyConfig = getSpecialtyConfig(specialty);
  return `diagnosis differential confirmatory tests treatment follow-up guidance ${specialtyConfig.webSearchPrefix}\n${buildPatientSummary(input)}`;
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
    const specialty = normalizeSpecialty(input.specialty);
    const specialtyConfig = getSpecialtyConfig(specialty);
    const scopedRankedInitial = await retrieveGroundedChunks({
      query: retrievalQuery,
      specialty,
      topK: 10,
      maxCandidates: 28,
      minScore: 5,
      requireSpecificEntityOverlap: false,
    });
    const scopedRanked = prioritizeCohortRelevantChunks(scopedRankedInitial, input);

    if (scopedRanked.length === 0) {
      return Response.json(
        {
          error:
            `Retrieved context is not relevant enough for ${specialtyConfig.label}. Upload or ingest matching guideline sources, then retry.`,
        },
        { status: 422 },
      );
    }

    const context = buildCitationContext(scopedRanked);
    const citations = extractCitationsFromChunks(scopedRanked);
    const systemPrompt = `${buildSystemPrompt(input.role, input.mode, specialty)}

You are now producing a structured diagnosis support assessment.
- This is decision support, not a definitive diagnosis.
- Keep output clinically clear, risk-aware, and citation-grounded.
- Always include uncertainty and what needs confirmation.`;

    const raw = await generateDiagnosis(systemPrompt, context, buildPatientSummary(input), input.model);
    const parsed = extractJson(raw);
    const assessment = normalizeAssessment(input, parsed, citations);

    return Response.json(assessment);
  } catch (error) {
    console.error('Diagnosis assessment failed:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to generate diagnosis assessment.' },
      { status: 500 },
    );
  }
}
