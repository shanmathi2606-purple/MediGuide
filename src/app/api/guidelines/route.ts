import { NextRequest } from 'next/server';
import { generateComparison } from '@/lib/gemini';
import { getIndexedGuidelineOptions } from '@/lib/chroma';
import { buildSystemPrompt } from '@/lib/prompts';
import { requireApiSession } from '@/lib/auth/api';
import { getAllCompareSources, getAllCompareTopics, normalizeSpecialty } from '@/lib/specialties';
import { getSourceAliases } from '@/lib/guideline-sources';
import { retrieveGroundedChunks } from '@/lib/retrieval';

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  try {
    const specialtyParam = request.nextUrl.searchParams.get('specialty');
    const specialty = specialtyParam ? normalizeSpecialty(specialtyParam) : undefined;
    const indexed = await getIndexedGuidelineOptions({ specialty });
    const fallbackSources = getAllCompareSources();
    const fallbackTopics = getAllCompareTopics();

    const sources = indexed.sources.length > 0
      ? indexed.sources.map((source) => ({ label: source.label, value: source.value, count: source.count }))
      : fallbackSources.map((source) => ({ ...source, count: 0 }));

    const topics = indexed.topics.length > 0 ? indexed.topics : fallbackTopics;

    return Response.json({
      specialty: specialty ?? 'all',
      sources,
      topics,
      indexedSourceCount: indexed.sources.length,
      indexedTopicCount: indexed.topics.length,
      scannedChunks: indexed.scanned,
    });
  } catch (err) {
    console.error('Guideline options lookup failed:', err);
    return Response.json({ error: err instanceof Error ? err.message : 'Failed to load options' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { sourceA, sourceB, topic, role = 'doctor', mode = 'clinical', specialty } = await request.json();

    if (!sourceA || !sourceB) {
      return Response.json({ error: 'sourceA and sourceB are required.' }, { status: 400 });
    }
    if (sourceA === sourceB) {
      return Response.json({ error: 'Choose two different sources to compare.' }, { status: 400 });
    }

    const normalizedTopic = typeof topic === 'string' ? topic.trim() : '';
    const retrievalQuery = normalizedTopic || `${sourceA} ${sourceB} key recommendations and differences`;
    const normalizedSpecialty = typeof specialty === 'string' ? normalizeSpecialty(specialty) : undefined;

    const [chunksA, chunksB] = await Promise.all([
      retrieveGroundedChunks({
        query: retrievalQuery,
        sourceAliases: getSourceAliases(sourceA),
        topK: 6,
        strictSourceMatch: true,
        specialty: normalizedSpecialty,
        requireSpecificEntityOverlap: false,
      }),
      retrieveGroundedChunks({
        query: retrievalQuery,
        sourceAliases: getSourceAliases(sourceB),
        topK: 6,
        strictSourceMatch: true,
        specialty: normalizedSpecialty,
        requireSpecificEntityOverlap: false,
      }),
    ]);

    if (chunksA.length === 0 || chunksB.length === 0) {
      const missing = [
        ...(chunksA.length === 0 ? [sourceA] : []),
        ...(chunksB.length === 0 ? [sourceB] : []),
      ];
      return Response.json(
        {
          error: `No indexed chunks found for: ${missing.join(', ')}. Run seed/ingest for those sources and retry.`,
        },
        { status: 404 },
      );
    }

    const contextA = chunksA.map((chunk) => chunk.content).join('\n\n');
    const contextB = chunksB.map((chunk) => chunk.content).join('\n\n');
    const systemPrompt = buildSystemPrompt(role, mode, normalizedSpecialty ?? 'general');
    const comparisonTopic = normalizedTopic || 'overall guidance';
    const comparison = await generateComparison(systemPrompt, contextA, contextB, comparisonTopic, sourceA, sourceB);

    return Response.json({
      comparison,
      citationsA: chunksA.map((chunk, index) => ({
        id: index + 1,
        source: chunk.metadata.source || 'Unknown source',
        page: chunk.metadata.page ?? 0,
        section: chunk.metadata.section || 'Unknown section',
        excerpt: (chunk.content || '').slice(0, 200),
        evidenceGrade: chunk.metadata.evidenceLevel || chunk.metadata.evidenceGrade,
        publicationDate: chunk.metadata.publicationDate,
      })),
      citationsB: chunksB.map((chunk, index) => ({
        id: index + 1,
        source: chunk.metadata.source || 'Unknown source',
        page: chunk.metadata.page ?? 0,
        section: chunk.metadata.section || 'Unknown section',
        excerpt: (chunk.content || '').slice(0, 200),
        evidenceGrade: chunk.metadata.evidenceLevel || chunk.metadata.evidenceGrade,
        publicationDate: chunk.metadata.publicationDate,
      })),
    });
  } catch (err) {
    console.error('Guidelines comparison failed:', err);
    return Response.json({ error: err instanceof Error ? err.message : 'Comparison failed' }, { status: 500 });
  }
}

