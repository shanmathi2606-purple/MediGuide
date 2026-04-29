import { redirect } from 'next/navigation';
import { type AuthSession } from './session';
import { getServerSession } from './session-server';

export { getServerSession };

export async function requireServerSession(): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) throw new Error('Unauthorized');
  return session;
}

export async function requirePageSession(nextPath: string): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}&reason=auth-required`);
  }
  return session;
}
