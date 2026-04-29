import { NextRequest } from 'next/server';
import { generatePathway, rerankChunks } from '@/lib/gemini';
import { buildSystemPrompt, buildCitationContext, extractCitationsFromChunks } from '@/lib/prompts';
import type { Citation, PathwayEdge, PathwayNode, RankedChunk, StagePathway } from '@/types';
import { requireApiSession } from '@/lib/auth/api';
import { getSpecialtyConfig, normalizeSpecialty } from '@/lib/specialties';
import { retrieveGroundedChunks } from '@/lib/retrieval';
import { getSourceAliases } from '@/lib/guideline-sources';

const ALLOWED_STAGES = ['stage-i', 'stage-ii', 'stage-iii', 'stage-iv'] as const;
const GENERAL_STAGE_LABELS: Record<(typeof ALLOWED_STAGES)[number], string> = {
  'stage-i': 'Assessment',
  'stage-ii': 'Differential',
  'stage-iii': 'Confirmatory Tests',
  'stage-iv': 'Treatment Plan',
};

type StageKey = (typeof ALLOWED_STAGES)[number];

const STAGE_RETRIEVAL_INTENTS: Record<StageKey, { queryTerms: string; stageKeywords: string[] }> = {
  'stage-i': {
    queryTerms: 'initial evaluation workup history physical exam baseline labs staging assessment risk',
    stageKeywords: ['assessment', 'workup', 'history', 'physical', 'exam', 'baseline', 'labs', 'staging', 'risk'],
  },
  'stage-ii': {
    queryTerms: 'differential diagnosis diagnostic reasoning histology pathology likely conditions',
    stageKeywords: ['differential', 'diagnosis', 'pathology', 'histology', 'condition', 'etiology'],
  },
  'stage-iii': {
    queryTerms: 'confirmatory tests biopsy histology biomarker testing her2 pd-l1 msi mmr ihc fish culture pcr serology blood tests imaging confirmation functional tests diagnostic criteria lab confirmation',
    stageKeywords: [
      'confirmatory',
      'biopsy',
      'histology',
      'biomarker',
      'her2',
      'pd-l1',
      'msi',
      'mmr',
      'ihc',
      'fish',
      'culture',
      'pcr',
      'serology',
      'blood test',
      'imaging',
      'functional',
      'diagnostic criteria',
      'lab confirmation',
      'testing',
    ],
  },
  'stage-iv': {
    queryTerms: 'treatment plan surgery chemotherapy systemic therapy regimen surveillance follow-up',
    stageKeywords: ['treatment', 'therapy', 'surgery', 'chemotherapy', 'systemic', 'regimen', 'surveillance', 'follow-up'],
  },
};

const STAGE_DEFAULT_TOPICS: Record<StageKey, string> = {
  'stage-i': 'initial clinical assessment and baseline workup',
  'stage-ii': 'differential diagnosis and competing conditions',
  'stage-iii': 'confirmatory testing and biomarker interpretation',
  'stage-iv': 'definitive treatment planning and follow-up',
};

interface GeneratedPathwayShape {
  title: string;
  description: string;
  nodes: Array<{
    id: string;
    label: string;
    description: string;
    type: PathwayNode['type'];
    guidelineRef: string;
    citationIds: number[];
  }>;
  edges: Array<{
    id: string;
    source: string;
    target: string;
    label?: string;
  }>;
}

function tokenize(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .split(/[^a-z0-9+-]+/g)
        .filter((token) => token.length >= 3),
    ),
  );
}

function stageKeywordMatchCount(chunk: RankedChunk, stageKeywords: string[]): number {
  const haystack =
    `${chunk.metadata.source} ${chunk.metadata.organization} ${chunk.metadata.section} ${chunk.content}`.toLowerCase();
  return stageKeywords.reduce((count, keyword) => (haystack.includes(keyword) ? count + 1 : count), 0);
}

function filterStageRelevantChunks(chunks: RankedChunk[], stage: StageKey): RankedChunk[] {
  const stageKeywords = STAGE_RETRIEVAL_INTENTS[stage].stageKeywords;
  const filtered = chunks.filter((chunk) => stageKeywordMatchCount(chunk, stageKeywords) > 0 || chunk.score >= 8);
  return filtered.length > 0 ? filtered : chunks;
}

function buildStageRetrievalQuery(args: {
  stage: StageKey;
  stageLabel: string;
  specialtyPrefix: string;
  topic?: string;
  strategy?: string;
}): string {
  const { stage, stageLabel, specialtyPrefix, topic, strategy } = args;
  const intent = STAGE_RETRIEVAL_INTENTS[stage];
  const topicText = topic?.trim().length ? topic.trim() : STAGE_DEFAULT_TOPICS[stage];
  return `${stageLabel} ${intent.queryTerms} ${specialtyPrefix} ${topicText} ${strategy ?? ''}`.trim();
}

function extractJson(text: string): GeneratedPathwayShape {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Pathway generator did not return JSON.');
  return JSON.parse(match[0]) as GeneratedPathwayShape;
}

function getEmptyStageMessage(stage: StageKey): string {
  if (stage === 'stage-iii') {
    return 'This selected guideline/source has limited confirmatory-test content for this topic. Try Assessment/Treatment Plan, refine the topic, or choose a more diagnostic source.';
  }
  return 'No cited source material found to build a pathway.';
}

function normalizeCitations(citationIds: number[], citations: Citation[]): Citation[] {
  const resolved = citationIds
    .map((id) => citations.find((citation) => citation.id === id))
    .filter((citation): citation is Citation => Boolean(citation));
  return resolved.length > 0 ? resolved : citations.slice(0, 1);
}

async function selectNodeCitations(
  node: GeneratedPathwayShape['nodes'][number],
  citations: Citation[],
  rankedChunks: RankedChunk[],
  stage: StageKey,
): Promise<Citation[]> {
  const stageKeywords = STAGE_RETRIEVAL_INTENTS[stage].stageKeywords;
  const nodeTokens = tokenize(`${node.label} ${node.description} ${node.guidelineRef}`);
  const preferredIds = new Set(normalizeCitations(node.citationIds, citations).map((citation) => citation.id));
  const nodeQuery = `${node.label}\n${node.description}\n${node.guidelineRef}`;

  let rerankById = new Map<string, number>();
  try {
    const reranked = await rerankChunks(
      nodeQuery,
      rankedChunks.map((chunk) => ({ id: chunk.id, content: chunk.content })),
    );
    rerankById = new Map(reranked.map((row) => [row.id, row.score]));
  } catch {
    // Keep fallback lexical scoring if rerank is unavailable.
  }

  const scored = rankedChunks
    .map((chunk, index) => {
      const citation = citations[index];
      if (!citation) return null;

      const haystack =
        `${chunk.metadata.source} ${chunk.metadata.organization} ${chunk.metadata.section} ${chunk.content}`.toLowerCase();
      const tokenMatches = nodeTokens.reduce((count, token) => (haystack.includes(token) ? count + 1 : count), 0);
      const stageMatches = stageKeywordMatchCount(chunk, stageKeywords);
      const preferredBonus = preferredIds.has(citation.id) ? 2 : 0;
      const nodeRerankScore = rerankById.get(chunk.id) ?? chunk.score;
      const score = tokenMatches * 2 + stageMatches * 2 + preferredBonus + nodeRerankScore;

      return { citation, score };
    })
    .filter((entry): entry is { citation: Citation; score: number } => Boolean(entry))
    .sort((a, b) => b.score - a.score);

  const strong = scored.filter((entry) => entry.score >= 7).slice(0, 2).map((entry) => entry.citation);
  if (strong.length > 0) return strong;

  const medium = scored.filter((entry) => entry.score >= 5).slice(0, 2).map((entry) => entry.citation);
  if (medium.length > 0) return medium;

  const resolved = normalizeCitations(node.citationIds, citations);
  if (resolved.length > 0) return resolved;
  return citations.slice(0, 1);
}

async function normalizePathway(
  stage: StageKey,
  generated: GeneratedPathwayShape,
  citations: Citation[],
  rankedChunks: RankedChunk[],
): Promise<StagePathway> {
  const nodes: PathwayNode[] = await Promise.all(
    generated.nodes.map(async (node, index) => ({
      id: node.id || `node-${index + 1}`,
      label: node.label,
      description: node.description,
      type: node.type,
      guidelineRef: node.guidelineRef,
      citations: await selectNodeCitations(node, citations, rankedChunks, stage),
    })),
  );

  const edges: PathwayEdge[] = generated.edges.map((edge, index) => ({
    id: edge.id || `edge-${index + 1}`,
    source: edge.source,
    target: edge.target,
    label: edge.label,
  }));

  return {
    stage,
    title: generated.title,
    description: generated.description,
    nodes,
    edges,
  };
}

function buildFallbackPathwayFromChunks(args: {
  stage: StageKey;
  stageLabel: string;
  topic?: string;
  strategy?: string;
  citations: Citation[];
  rankedChunks: RankedChunk[];
}): StagePathway {
  const { stage, stageLabel, topic, strategy, citations, rankedChunks } = args;

  const stageType: PathwayNode['type'] =
    stage === 'stage-i'
      ? 'diagnosis'
      : stage === 'stage-ii'
        ? 'diagnosis'
        : stage === 'stage-iii'
          ? 'staging'
          : 'followup';

  const top = rankedChunks.slice(0, Math.min(4, rankedChunks.length));
  const nodes: PathwayNode[] = top.map((chunk, index) => {
    const citation = citations[index];
    const section = chunk.metadata.section?.trim() || 'Guideline evidence';
    const shortDescription = chunk.content.replace(/\s+/g, ' ').slice(0, 280).trim();
    return {
      id: `${stage}-fallback-${index + 1}`,
      label: `${index + 1}. ${section}`,
      description: shortDescription,
      type: stageType,
      guidelineRef: chunk.metadata.source,
      citations: citation ? [citation] : [],
    };
  });

  const edges: PathwayEdge[] = nodes.slice(1).map((node, index) => ({
    id: `${stage}-fallback-edge-${index + 1}`,
    source: nodes[index].id,
    target: node.id,
  }));

  return {
    stage,
    title: `${stageLabel} evidence summary`,
    description:
      `Structured pathway JSON was unavailable, so this view is generated directly from retrieved citations` +
      `${topic ? ` for "${topic}"` : ''}` +
      `${strategy ? ` using ${strategy}` : ''}.`,
    nodes,
    edges,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const stage = request.nextUrl.searchParams.get('stage') || 'stage-i';
  const topic = request.nextUrl.searchParams.get('topic') || '';
  const strategy = request.nextUrl.searchParams.get('strategy') || '';
  const specialtyParam = request.nextUrl.searchParams.get('specialty');
  const specialty = specialtyParam ? normalizeSpecialty(specialtyParam) : null;
  const specialtyConfig = specialty ? getSpecialtyConfig(specialty) : null;

  if (!ALLOWED_STAGES.includes(stage as (typeof ALLOWED_STAGES)[number])) {
    return Response.json(
      { error: `Invalid stage. Allowed values: ${ALLOWED_STAGES.join(', ')}` },
      { status: 400 },
    );
  }

  try {
    const stageKey = stage as StageKey;
    const stageLabel = specialty === 'general'
      ? GENERAL_STAGE_LABELS[stageKey]
      : stage.replace('stage-', 'stage ');
    const retrievalQuery = buildStageRetrievalQuery({
      stage: stageKey,
      stageLabel,
      specialtyPrefix: specialtyConfig?.webSearchPrefix ?? 'medical guideline',
      topic,
      strategy,
    });
    const retrieved = await retrieveGroundedChunks({
      query: retrievalQuery,
      specialty: strategy ? undefined : (specialty ?? 'general'),
      sourceAliases: strategy ? getSourceAliases(strategy) : undefined,
      sourceFilter: strategy || undefined,
      topK: 12,
      maxCandidates: 36,
      minScore: 4,
      strictSourceMatch: Boolean(strategy),
      requireSpecificEntityOverlap: false,
    });
    const rankedChunks = filterStageRelevantChunks(retrieved, stageKey).slice(0, 10);

    if (rankedChunks.length === 0) {
      return Response.json({ error: getEmptyStageMessage(stageKey) }, { status: 404 });
    }

    const context = buildCitationContext(rankedChunks);
    const citations = extractCitationsFromChunks(rankedChunks);
    const generatedText = await generatePathway(
      buildSystemPrompt('doctor', 'clinical', specialty ?? 'general'),
      context,
      stage,
      topic?.trim() || STAGE_DEFAULT_TOPICS[stageKey],
      strategy || undefined,
      {
        stageLabel,
        pathwayKind: specialty === 'general' ? 'workflow' : 'pathway',
      },
    );

    let pathway: StagePathway;
    try {
      const generated = extractJson(generatedText);
      pathway = await normalizePathway(stageKey, generated, citations, rankedChunks);
    } catch (jsonErr) {
      console.warn('Pathway generator returned non-JSON output. Falling back to citation-driven pathway.', jsonErr);
      pathway = buildFallbackPathwayFromChunks({
        stage: stageKey,
        stageLabel,
        topic: topic?.trim() || undefined,
        strategy: strategy || undefined,
        citations,
        rankedChunks,
      });
    }

    return Response.json(pathway);
  } catch (err) {
    console.error('Dynamic pathway generation failed:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to generate pathway' },
      { status: 500 },
    );
  }
}
