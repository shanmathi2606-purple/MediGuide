import type { UserRole, ContentMode, RankedChunk, Citation, Specialty } from '@/types';
import { getSpecialtyConfig, normalizeSpecialty } from './specialties';

const ROLE_LABELS: Record<UserRole, string> = {
  doctor: 'Doctor',
  researcher: 'Researcher',
  student: 'Student',
  patient: 'Patient',
};

const MODE_LABELS: Record<ContentMode, string> = {
  clinical: 'Clinical',
  simplified: 'Simplified',
};

function buildRoleInstructions(role: UserRole, mode: ContentMode): string {
  if (role === 'doctor') {
    return `Write for a practicing clinician.
- Lead with the direct answer.
- Organize treatment options by stage, biomarker, resectability, or line of therapy when relevant.
- Call out strategy tradeoffs and where guidelines differ.`;
  }

  if (role === 'researcher') {
    return `Write for a clinical researcher.
- Emphasize evidence framing, guideline agreement/disagreement, and biomarker logic.
- Distinguish established guidance from supplementary or emerging context.
- Highlight when a direct strategy comparison would be useful.`;
  }

  if (role === 'student') {
    return `Write for a learner.
- Use a teaching structure: what it is, when it applies, and why it matters.
- Define technical terms briefly.
- Keep the explanation accurate but easier to follow than the source PDFs.`;
  }

  if (role === 'patient' || mode === 'simplified') {
    return `Write for a patient or non-specialist.
- Use plain language.
- Avoid unexplained jargon.
- When describing treatment choices, explain what each approach is trying to do.`;
  }

  return '';
}

function buildCitationRules(): string {
  return `CITATION RULES (MANDATORY):
- Answer based ONLY on the provided context.
- You MUST cite EVERY factual claim using [1], [2], etc. matching the numbered context blocks.
- Do NOT make any medical or factual statement without a citation.
- Multiple citations per sentence are encouraged when information comes from multiple sources.
- If the context does not contain enough information, say so clearly and stop.
- Never fabricate medical information or citations.
- If treatment strategies are discussed, compare them explicitly when the context supports comparison.
- If the user asks what to do next, present the answer as a stepwise pathway when the context supports it.
- If multiple sources disagree, state the disagreement explicitly and cite each source.
- Do not merge conflicting recommendations into one statement without attribution.`;
}

function buildSpecialtyInstruction(specialty: Specialty): string {
  if (specialty === 'gastric') {
    return 'Scope focus: gastric oncology guidelines and related evidence-backed decision support.';
  }

  return `Scope focus: general medical guideline support.
- Stay within the provided sources and avoid assuming oncology context unless explicitly present.
- When the user asks a specialty-specific question, answer only if that specialty evidence appears in context.`;
}

export function buildSystemPrompt(
  role: UserRole,
  mode: ContentMode,
  specialtyInput: Specialty = 'general',
): string {
  const specialty = normalizeSpecialty(specialtyInput);
  const specialtyConfig = getSpecialtyConfig(specialty);
  return `You are ${specialtyConfig.assistantName}, a clinical guidelines assistant.
Audience level: ${ROLE_LABELS[role]}
Mode: ${MODE_LABELS[mode]}
Specialty profile: ${specialtyConfig.label}

${buildCitationRules()}
${buildSpecialtyInstruction(specialty)}

${buildRoleInstructions(role, mode)}`;
}

export function buildWebPrompt(
  role: UserRole,
  mode: ContentMode,
  includeGuidelinePriority: boolean,
  specialtyInput: Specialty = 'general',
): string {
  const specialty = normalizeSpecialty(specialtyInput);
  const specialtyConfig = getSpecialtyConfig(specialty);
  const priority = includeGuidelinePriority
    ? '- When curated guideline context and web search disagree, prefer the curated guideline context and note the discrepancy.'
    : '- Prefer authoritative medical sources and clearly say when the available web context is limited.';

  return `You are ${specialtyConfig.assistantName}, a clinical intelligence assistant.
Audience level: ${ROLE_LABELS[role]}
Mode: ${MODE_LABELS[mode]}
Specialty profile: ${specialtyConfig.label}

You have been provided with cited context from guideline retrieval, web search, or both.

${buildCitationRules()}
${priority}
${buildSpecialtyInstruction(specialty)}

${buildRoleInstructions(role, mode)}`;
}

export function buildCitationContext(chunks: RankedChunk[]): string {
  return chunks
    .map((chunk, i) => {
      const m = chunk.metadata;
      const evidence = m.evidenceLevel || m.evidenceGrade;
      const published = m.publicationDate ? ` | Date: ${m.publicationDate}` : '';
      const publisher = m.publisher ? ` | Publisher: ${m.publisher}` : '';
      const guidelineType = m.guidelineType ? ` | Type: ${m.guidelineType}` : '';
      return `[${i + 1}] Source: ${m.source} | Page: ${m.page} | Section: ${m.section}${publisher}${guidelineType}${published}${evidence ? ` | Evidence: ${evidence}` : ''}\n${chunk.content}`;
    })
    .join('\n\n');
}

export function extractCitationsFromChunks(chunks: RankedChunk[]): Citation[] {
  return chunks.map((chunk, i) => ({
    id: i + 1,
    source: chunk.metadata.source,
    page: chunk.metadata.page,
    section: chunk.metadata.section,
    excerpt: chunk.content.slice(0, 200),
    specialty: chunk.metadata.specialty,
    publisher: chunk.metadata.publisher,
    guidelineType: chunk.metadata.guidelineType,
    evidenceGrade: chunk.metadata.evidenceLevel || chunk.metadata.evidenceGrade,
    evidenceLevel: chunk.metadata.evidenceLevel,
    publicationDate: chunk.metadata.publicationDate,
  }));
}

export function buildNonRagSystemPrompt(specialtyInput: Specialty = 'general'): string {
  const specialty = normalizeSpecialty(specialtyInput);
  const specialtyLabel =
    specialty === 'gastric' ? 'gastric oncology clinical guidance' : 'general medical guideline support';

  return `You are a clinical assistant answering from general medical knowledge only.
You do NOT have access to any clinical guideline documents.
Answer based on your training data. Be transparent about uncertainty.
Do NOT fabricate citations or reference numbers. If unsure, say so clearly.

Current scope requested by user: ${specialtyLabel}.
Provide accurate, helpful information, but acknowledge that your answers are from general knowledge and may not reflect the latest guideline updates.`;
}

export const NON_RAG_SYSTEM_PROMPT = buildNonRagSystemPrompt('general');
