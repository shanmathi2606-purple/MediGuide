import { healthCheck, getCollectionCount } from '@/lib/chroma';

export async function GET() {
  const [healthy, count] = await Promise.all([healthCheck(), getCollectionCount()]);
  return Response.json({ chromadb: healthy ? 'connected' : 'disconnected', documentCount: count });
}
