import { healthCheck, getCollectionCount } from '@/lib/chroma';
import { requireApiSession } from '@/lib/auth/api';

export async function GET() {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const [healthy, count] = await Promise.all([healthCheck(), getCollectionCount()]);
  return Response.json({ chromadb: healthy ? 'connected' : 'disconnected', documentCount: count });
}
