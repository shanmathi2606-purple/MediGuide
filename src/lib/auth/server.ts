import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { type AuthSession, SESSION_COOKIE_NAME, getSessionFromToken } from './session';

export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromToken(token);
}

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
