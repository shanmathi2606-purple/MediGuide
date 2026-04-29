import { streamChat } from './gemini';
import {
  buildSystemPrompt,
  buildCitationContext,
  extractCitationsFromChunks,
  buildWebPrompt,
  buildNonRagSystemPrompt,
} from './prompts';
import { searchWeb, webResultsToChunks, webResultsToCitations } from './web-search';
import { retrieveGroundedChunks } from './retrieval';
import type { UserRole, ContentMode, Citation, Specialty } from '@/types';
import { getSpecialtyConfig, normalizeSpecialty } from './specialties';

export interface RAGStreamResult {
  stream: AsyncGenerator<string>;
  citations: Citation[];
}

const WEB_FALLBACK_ENABLED = process.env.RAG_ENABLE_WEB_FALLBACK === 'true';

function buildGeneralChatPrompt(specialty: Specialty): string {
  const config = getSpecialtyConfig(specialty);
  return `You are ${config.assistantName}, a friendly clinical intelligence assistant for ${config.label}.

You can handle greetings, clarifications, and brief conversational turns.

If the user starts moving into medical advice, diagnosis, treatment, or prognosis, remind them that you answer those questions best when you have cited source context.

Never fabricate medical information. Be concise and helpful.`;
}

function isMedicalQuery(question: string): boolean {
  const medicalKeywords = [
    'cancer', 'tumor', 'tumour', 'treatment', 'therapy', 'chemo', 'surgery',
    'staging', 'stage', 'diagnosis', 'prognosis', 'symptom', 'guideline',
    'immunotherapy', 'radiation', 'palliative', 'metast', 'lymph', 'node', 'biopsy',
    'clinical', 'patient', 'drug', 'medication', 'dose', 'regimen',
    'pathology', 'histology', 'biomarker', 'survival', 'recurrence',
    'screening', 'surveillance', 'pathway', 'approach', 'strategy', 'compare',
    'options', 'nccn', 'esmo', 'ajcc', 'tnm', 'h. pylori', 'her2', 'gastric', 'stomach',
    'nice', 'guidance', 'anaesthesia', 'anesthesia', 'sedation', 'hypothermia', 'perioperative', 'icu', 'monitor',
    'fever', 'temperature', 'infection', 'inflammation', 'cough', 'diarrhea', 'vomiting', 'nausea',
    'abdominal pain', 'chest pain', 'headache', 'rash', 'fatigue', 'dizziness', 'shortness of breath',
  ];

  const lower = question.toLowerCase();
  return medicalKeywords.some((kw) => lower.includes(kw));
}

function isSmallTalkQuery(question: string): boolean {
  const normalized = question.trim().toLowerCase();
  if (!normalized) return true;
  if (normalized.length <= 4) return ['hi', 'hey', 'yo'].includes(normalized);

  const patterns = [
    /^(hi|hello|hey|good morning|good afternoon|good evening)\b/,
    /\b(thank you|thanks|thx)\b/,
    /\b(who are you|what can you do|help me use|how does this work)\b/,
  ];

  return patterns.some((pattern) => pattern.test(normalized));
}

export async function directQuery(
  question: string,
  role: UserRole,
  mode: ContentMode,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
  specialtyInput: Specialty = 'general',
  model?: string,
): Promise<RAGStreamResult> {
  const specialty = normalizeSpecialty(specialtyInput);
  const nonRagHistory = conversationHistory.filter((entry) => entry.role === 'user').slice(-8);
  const stream = streamChat(
    buildNonRagSystemPrompt(specialty),
    question,
    '',
    nonRagHistory,
    model,
  );
  return { stream, citations: [] };
}

export async function ragQuery(
  question: string,
  role: UserRole,
  mode: ContentMode,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
  specialtyInput: Specialty = 'general',
  sourceFilter?: string,
  model?: string,
): Promise<RAGStreamResult> {
  const specialty = normalizeSpecialty(specialtyInput);
  const specialtyConfig = getSpecialtyConfig(specialty);
  const medical = isMedicalQuery(question);

  const [rankedChunks, webResults] = await Promise.all([
    (async () => {
      try {
        return await retrieveGroundedChunks({
          query: question,
          specialty,
          sourceFilter,
          topK: 8,
        });
      } catch {
        return [];
      }
    })(),
    WEB_FALLBACK_ENABLED && medical
      ? searchWeb(`${specialtyConfig.webSearchPrefix} ${question}`, 5)
      : Promise.resolve([]),
  ]);

  const hasRag = rankedChunks.length > 0;
  const hasWeb = webResults.length > 0;

  if (hasRag && hasWeb) {
    const webChunks = webResultsToChunks(webResults);
    const combinedChunks = [...rankedChunks, ...webChunks];
    const context = buildCitationContext(combinedChunks);
    const ragCitations = extractCitationsFromChunks(rankedChunks);
    const webCitations = webResultsToCitations(webResults, ragCitations.length + 1);
    const citations = [...ragCitations, ...webCitations];
    const stream = streamChat(
      buildWebPrompt(role, mode, true, specialty),
      question,
      context,
      conversationHistory,
      model,
    );
    return { stream, citations };
  }

  if (hasRag) {
    const context = buildCitationContext(rankedChunks);
    const citations = extractCitationsFromChunks(rankedChunks);
    const stream = streamChat(
      buildSystemPrompt(role, mode, specialty),
      question,
      context,
      conversationHistory,
      model,
    );
    return { stream, citations };
  }

  if (hasWeb) {
    const webChunks = webResultsToChunks(webResults);
    const context = buildCitationContext(webChunks);
    const citations = webResultsToCitations(webResults);
    const stream = streamChat(
      buildWebPrompt(role, mode, false, specialty),
      question,
      context,
      conversationHistory,
      model,
    );
    return { stream, citations };
  }

  if (medical) {
    async function* unavailableStream() {
      yield 'I could not find enough relevant guideline context to answer safely in document-grounded mode. ';
      yield 'Try a more specific query, upload/ingest relevant guidelines, or switch to RAG Off for a general non-cited response.';
    }

    return { stream: unavailableStream(), citations: [] };
  }

  if (isSmallTalkQuery(question)) {
    return {
      stream: streamChat(buildGeneralChatPrompt(specialty), question, '', conversationHistory, model),
      citations: [],
    };
  }

  async function* unavailableStream() {
    yield 'I could not find enough relevant guideline context to answer in document-grounded mode. ';
    yield 'RAG mode responds only from retrieved indexed documents. Upload/ingest relevant guidelines, refine your query, or switch to RAG Off for a general non-cited response.';
  }

  return { stream: unavailableStream(), citations: [] };
}
