import { embedText, streamChat, rerankChunks } from './gemini';
import { queryDocuments } from './chroma';
import { buildSystemPrompt, buildCitationContext, extractCitationsFromChunks, buildWebPrompt } from './prompts';
import { searchWeb, webResultsToChunks, webResultsToCitations } from './web-search';
import type { UserRole, ContentMode, Citation, RankedChunk } from '@/types';

export interface RAGStreamResult {
  stream: AsyncGenerator<string>;
  citations: Citation[];
}

const GENERAL_CHAT_PROMPT = `You are GastroGuide AI, a friendly clinical intelligence assistant specializing in gastric cancer.

You can handle greetings, clarifications, and brief conversational turns.

If the user starts moving into medical advice, diagnosis, staging, treatment, or prognosis, remind them that you answer those questions best when you have cited source context.

Never fabricate medical information. Be concise and helpful.`;

function isMedicalQuery(question: string): boolean {
  const medicalKeywords = [
    'cancer', 'tumor', 'tumour', 'treatment', 'therapy', 'chemo', 'surgery',
    'staging', 'stage', 'diagnosis', 'prognosis', 'symptom', 'gastric',
    'stomach', 'nccn', 'esmo', 'guideline', 'her2', 'immunotherapy',
    'radiation', 'palliative', 'metast', 'lymph', 'node', 'biopsy',
    'endoscop', 'resect', 'adenocarcinoma', 'tnm', 'ajcc', 'clinical',
    'patient', 'drug', 'medication', 'dose', 'regimen', 'flot', 'folfox',
    'pembrolizumab', 'nivolumab', 'trastuzumab', 'ramucirumab',
    'pathology', 'histology', 'biomarker', 'msi', 'pd-l1', 'survival',
    'recurrence', 'oncolog', 'gastrect', 'neoadjuvant', 'adjuvant',
    'perioperative', 'screening', 'surveillance', 'pathway', 'approach',
    'strategy', 'compare', 'options',
  ];

  const lower = question.toLowerCase();
  return medicalKeywords.some((kw) => lower.includes(kw));
}

export async function directQuery(
  question: string,
  role: UserRole,
  mode: ContentMode,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
  model?: string,
): Promise<RAGStreamResult> {
  const { NON_RAG_SYSTEM_PROMPT } = await import('./prompts');
  const stream = streamChat(NON_RAG_SYSTEM_PROMPT, question, '', conversationHistory, model);
  return { stream, citations: [] };
}

export async function ragQuery(
  question: string,
  role: UserRole,
  mode: ContentMode,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
  sourceFilter?: string,
  model?: string,
): Promise<RAGStreamResult> {
  const medical = isMedicalQuery(question);

  const [ragResult, webResults] = await Promise.all([
    (async () => {
      try {
        const queryEmbedding = await embedText(question);
        const filters = sourceFilter ? { source: sourceFilter } : undefined;
        return await queryDocuments(queryEmbedding, 8, filters);
      } catch {
        return [];
      }
    })(),
    medical ? searchWeb(`gastric cancer ${question}`, 5) : Promise.resolve([]),
  ]);

  let rankedChunks: RankedChunk[] = [];
  if (ragResult.length > 0) {
    try {
      const scores = await rerankChunks(
        question,
        ragResult.map((chunk) => ({ id: chunk.id, content: chunk.content })),
      );

      rankedChunks = ragResult
        .map((chunk) => ({
          ...chunk,
          score: scores.find((score) => score.id === chunk.id)?.score ?? 5,
        }))
        .filter((chunk) => chunk.score >= 5)
        .sort((a, b) => b.score - a.score);
    } catch {
      rankedChunks = ragResult.map((chunk) => ({ ...chunk, score: 5 }));
    }
  }

  const hasRag = rankedChunks.length > 0;
  const hasWeb = webResults.length > 0;

  if (hasRag && hasWeb) {
    const webChunks = webResultsToChunks(webResults);
    const combinedChunks = [...rankedChunks, ...webChunks];
    const context = buildCitationContext(combinedChunks);
    const ragCitations = extractCitationsFromChunks(rankedChunks);
    const webCitations = webResultsToCitations(webResults, ragCitations.length + 1);
    const citations = [...ragCitations, ...webCitations];
    const stream = streamChat(buildWebPrompt(role, mode, true), question, context, conversationHistory, model);
    return { stream, citations };
  }

  if (hasRag) {
    const context = buildCitationContext(rankedChunks);
    const citations = extractCitationsFromChunks(rankedChunks);
    const stream = streamChat(buildSystemPrompt(role, mode), question, context, conversationHistory, model);
    return { stream, citations };
  }

  if (hasWeb) {
    const webChunks = webResultsToChunks(webResults);
    const context = buildCitationContext(webChunks);
    const citations = webResultsToCitations(webResults);
    const stream = streamChat(buildWebPrompt(role, mode, false), question, context, conversationHistory, model);
    return { stream, citations };
  }

  if (medical) {
    async function* unavailableStream() {
      yield 'I do not have enough cited source material to answer that safely right now. ';
      yield 'Try narrowing the question, comparing strategies on the comparison page, or opening the treatment pathway view for a stage-specific overview.';
    }

    return { stream: unavailableStream(), citations: [] };
  }

  return {
    stream: streamChat(GENERAL_CHAT_PROMPT, question, '', conversationHistory, model),
    citations: [],
  };
}
