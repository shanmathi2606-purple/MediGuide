import { cookies } from 'next/headers';
import { type AuthSession, SESSION_COOKIE_NAME, getSessionFromToken } from './session';

export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromToken(token);
}

