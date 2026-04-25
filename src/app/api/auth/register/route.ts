import { cookies } from 'next/headers';
import { createSession, createUser, getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth/session';

export const runtime = 'nodejs';

type RegisterBody = {
  email?: string;
  password?: string;
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(request: Request) {
  try {
    const body: RegisterBody = await request.json();
    const email = body.email?.trim() || '';
    const password = body.password?.trim() || '';

    if (!isValidEmail(email)) {
      return Response.json({ error: 'Please enter a valid email.' }, { status: 400 });
    }
    if (password.length < 8) {
      return Response.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const user = createUser(email, password);
    const token = createSession(user.id);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    return Response.json({ user });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed';
    if (message.includes('already exists')) {
      return Response.json({ error: message }, { status: 409 });
    }
    return Response.json({ error: message }, { status: 500 });
  }
}
