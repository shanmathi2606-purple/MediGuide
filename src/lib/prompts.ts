import type { UserRole, ContentMode, RankedChunk, Citation } from '@/types';

const ROLE_LABELS: Record<UserRole, string> = { doctor: 'Doctor', researcher: 'Researcher', student: 'Student', patient: 'Patient' };
const MODE_LABELS: Record<ContentMode, string> = { clinical: 'Clinical', simplified: 'Simplified' };

export function buildSystemPrompt(role: UserRole, mode: ContentMode): string {
  const roleLabel = ROLE_LABELS[role];
  const modeLabel = MODE_LABELS[mode];
  const basePrompt = `You are a gastric cancer clinical guidelines assistant.\nAudience level: ${roleLabel}\nMode: ${modeLabel}\n\nAnswer based ONLY on the provided context.\nCite sources using [1], [2], etc. matching the numbered context blocks below.\nIf the context doesn't contain enough information, say so clearly.\nNever fabricate medical information.`;
  if (role === 'patient' || mode === 'simplified') {
    return basePrompt + `\n\nUse plain language. Avoid medical jargon. Explain technical terms when you must use them.`;
  }
  return basePrompt;
}

export function buildCitationContext(chunks: RankedChunk[]): string {
  return chunks.map((chunk, i) => {
    const m = chunk.metadata;
    return `[${i + 1}] Source: ${m.source} | Page: ${m.page} | Section: ${m.section}${m.evidenceGrade ? ` | Evidence: ${m.evidenceGrade}` : ''}\n${chunk.content}`;
  }).join('\n\n');
}

export function extractCitationsFromChunks(chunks: RankedChunk[]): Citation[] {
  return chunks.map((chunk, i) => ({
    id: i + 1,
    source: chunk.metadata.source,
    page: chunk.metadata.page,
    section: chunk.metadata.section,
    excerpt: chunk.content.slice(0, 200),
    evidenceGrade: chunk.metadata.evidenceGrade,
    publicationDate: chunk.metadata.publicationDate,
  }));
}
