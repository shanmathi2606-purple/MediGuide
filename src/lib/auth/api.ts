import type { AuthSession } from './session';
import { getServerSession } from './session-server';

export async function requireApiSession(): Promise<{ session?: AuthSession; response?: Response }> {
  const session = await getServerSession();
  if (!session) {
    return {
      response: Response.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  return { session };
}
