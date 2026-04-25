import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, getSessionFromToken, getSessionCookieOptions } from '@/lib/auth/session';

const PROTECTED_PREFIXES = ['/chat', '/diagnosis', '/compare', '/dashboard', '/metrics', '/pathways'];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export default function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? getSessionFromToken(token) : null;

  if (pathname === '/login' && session) {
    return NextResponse.redirect(new URL('/chat', req.nextUrl));
  }

  if (isProtectedPath(pathname) && !session) {
    const loginUrl = new URL('/login', req.nextUrl);
    loginUrl.searchParams.set('next', `${pathname}${req.nextUrl.search}`);
    loginUrl.searchParams.set('reason', 'auth-required');
    const response = NextResponse.redirect(loginUrl);
    if (token) {
      response.cookies.set(SESSION_COOKIE_NAME, '', {
        ...getSessionCookieOptions(),
        maxAge: 0,
      });
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/login', '/chat/:path*', '/diagnosis/:path*', '/compare/:path*', '/dashboard/:path*', '/metrics/:path*', '/pathways/:path*'],
};
