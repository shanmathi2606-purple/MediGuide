import { getServerSession } from '@/lib/auth/session-server';

export const runtime = 'nodejs';

export async function GET() {
  const session = await getServerSession();
  if (!session) return Response.json({ authenticated: false }, { status: 200 });
  return Response.json({
    authenticated: true,
    user: session.user,
    expiresAt: session.expiresAt,
  });
}
