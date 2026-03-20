import { NextRequest } from 'next/server';
import { embedText } from '@/lib/gemini';
import { queryDocuments } from '@/lib/chroma';

export async function POST(request: NextRequest) {
  try {
    const { query, source, topK = 8 } = await request.json();
    if (!query?.trim()) return Response.json({ error: 'Query is required' }, { status: 400 });
    const embedding = await embedText(query);
    const filters = source ? { source } : undefined;
    const results = await queryDocuments(embedding, topK, filters);
    return Response.json({ results });
  } catch { return Response.json({ error: 'Search failed' }, { status: 500 }); }
}
