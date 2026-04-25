import { NextRequest } from 'next/server';
import { embedText, generatePathway, rerankChunks } from '@/lib/gemini';
import { queryDocuments } from '@/lib/chroma';
import { buildSystemPrompt, buildCitationContext, extractCitationsFromChunks } from '@/lib/prompts';
import type { Citation, PathwayEdge, PathwayNode, RankedChunk, StagePathway } from '@/types';
import { requireApiSession } from '@/lib/auth/api';

const ALLOWED_STAGES = ['stage-i', 'stage-ii', 'stage-iii', 'stage-iv'] as const;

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

function extractJson(text: string): GeneratedPathwayShape {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Pathway generator did not return JSON.');
  return JSON.parse(match[0]) as GeneratedPathwayShape;
}

function normalizeCitations(citationIds: number[], citations: Citation[]): Citation[] {
  const resolved = citationIds
    .map((id) => citations.find((citation) => citation.id === id))
    .filter((citation): citation is Citation => Boolean(citation));
  return resolved.length > 0 ? resolved : citations.slice(0, 1);
}

function normalizePathway(
  stage: string,
  generated: GeneratedPathwayShape,
  citations: Citation[],
): StagePathway {
  const nodes: PathwayNode[] = generated.nodes.map((node, index) => ({
    id: node.id || `node-${index + 1}`,
    label: node.label,
    description: node.description,
    type: node.type,
    guidelineRef: node.guidelineRef,
    citations: normalizeCitations(node.citationIds, citations),
  }));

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

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const stage = request.nextUrl.searchParams.get('stage') || 'stage-i';
  const topic = request.nextUrl.searchParams.get('topic') || '';
  const strategy = request.nextUrl.searchParams.get('strategy') || '';

  if (!ALLOWED_STAGES.includes(stage as (typeof ALLOWED_STAGES)[number])) {
    return Response.json(
      { error: `Invalid stage. Allowed values: ${ALLOWED_STAGES.join(', ')}` },
      { status: 400 },
    );
  }

  try {
    const retrievalQuery = `${stage.replace('-', ' ')} gastric cancer ${topic} ${strategy}`.trim();
    const embedding = await embedText(retrievalQuery);
    const filters = strategy ? { source: strategy } : undefined;
    const chunks = await queryDocuments(embedding, 10, filters);

    if (chunks.length === 0) {
      return Response.json({ error: 'No cited source material found to build a pathway.' }, { status: 404 });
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
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);
    } catch {
      rankedChunks = chunks.map((chunk) => ({ ...chunk, score: 5 })).slice(0, 8);
    }

    const context = buildCitationContext(rankedChunks);
    const citations = extractCitationsFromChunks(rankedChunks);
    const generatedText = await generatePathway(
      buildSystemPrompt('doctor', 'clinical'),
      context,
      stage,
      topic || undefined,
      strategy || undefined,
    );

    const generated = extractJson(generatedText);
    const pathway = normalizePathway(stage, generated, citations);
    return Response.json(pathway);
  } catch (err) {
    console.error('Dynamic pathway generation failed:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to generate pathway' },
      { status: 500 },
    );
  }
}
