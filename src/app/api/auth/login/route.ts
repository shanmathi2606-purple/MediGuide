import { cookies } from 'next/headers';
import { authenticateUser, createSession, getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth/session';

export const runtime = 'nodejs';

type LoginBody = {
  email?: string;
  password?: string;
};

export async function POST(request: Request) {
  try {
    const body: LoginBody = await request.json();
    const email = body.email?.trim() || '';
    const password = body.password?.trim() || '';

    if (!email || !password) {
      return Response.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const user = authenticateUser(email, password);
    if (!user) return Response.json({ error: 'Invalid credentials.' }, { status: 401 });

    const token = createSession(user.id);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    return Response.json({ user });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed';
    return Response.json({ error: message }, { status: 500 });
  }
}
