import { NextRequest } from 'next/server';
import { embedText } from '@/lib/gemini';
import { queryDocuments } from '@/lib/chroma';
import { requireApiSession } from '@/lib/auth/api';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { query, source, topK = 8 } = await request.json();
    if (!query?.trim()) return Response.json({ error: 'Query is required' }, { status: 400 });
    const embedding = await embedText(query);
    const filters = source ? { source } : undefined;
    const results = await queryDocuments(embedding, topK, filters);
    return Response.json({ results });
  } catch (err) {
    console.error('Search request failed:', err);
    return Response.json({ error: err instanceof Error ? err.message : 'Search failed' }, { status: 500 });
  }
}
