import { NextRequest } from 'next/server';
import { embedText } from '@/lib/gemini';
import { queryDocuments } from '@/lib/chroma';
import { requireApiSession } from '@/lib/auth/api';
import { normalizeSpecialty } from '@/lib/specialties';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { query, source, topK = 8, specialty } = await request.json();
    if (!query?.trim()) return Response.json({ error: 'Query is required' }, { status: 400 });
    const embedding = await embedText(query);
    const normalizedSpecialty = typeof specialty === 'string' ? normalizeSpecialty(specialty) : undefined;
    const filters = {
      ...(source ? { source } : {}),
      ...(normalizedSpecialty ? { specialty: normalizedSpecialty } : {}),
    };
    let results = await queryDocuments(embedding, topK, filters);
    if (results.length === 0) {
      // Backward compatibility for chunks written before specialty metadata existed.
      results = await queryDocuments(embedding, topK, source ? { source } : undefined);
    }
    return Response.json({ results });
  } catch (err) {
    console.error('Search request failed:', err);
    return Response.json({ error: err instanceof Error ? err.message : 'Search failed' }, { status: 500 });
  }
}
