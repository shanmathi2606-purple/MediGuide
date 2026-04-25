import { randomBytes } from 'node:crypto';
import type { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies';
import { decryptText, encryptText, hashPassword, hashValue, normalizeEmail, verifyPassword } from './crypto';
import { type DbSessionWithUserRow, type DbUserRow, getAuthDb } from './db';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const SESSION_COOKIE_NAME = 'gg_session';

export type AuthUser = {
  id: number;
  email: string;
};

export type AuthSession = {
  user: AuthUser;
  expiresAt: number;
};

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export function getSessionCookieOptions(): Partial<ResponseCookie> {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function createUser(email: string, password: string): AuthUser {
  const normalizedEmail = normalizeEmail(email);
  const db = getAuthDb();
  const emailHash = hashValue(normalizedEmail);

  const existing = db
    .prepare<[string], Pick<DbUserRow, 'id'>>('SELECT id FROM users WHERE email_hash = ?')
    .get(emailHash);
  if (existing) throw new Error('An account with this email already exists.');

  const now = nowSeconds();
  const result = db
    .prepare<[string, string, string, number, number]>(
      `INSERT INTO users (email_hash, email_encrypted, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(emailHash, encryptText(normalizedEmail), hashPassword(password), now, now);

  return { id: Number(result.lastInsertRowid), email: normalizedEmail };
}

export function authenticateUser(email: string, password: string): AuthUser | null {
  const normalizedEmail = normalizeEmail(email);
  const db = getAuthDb();
  const emailHash = hashValue(normalizedEmail);

  const user = db
    .prepare<[string], DbUserRow>('SELECT * FROM users WHERE email_hash = ?')
    .get(emailHash);
  if (!user) return null;

  if (!verifyPassword(password, user.password_hash)) return null;
  return { id: user.id, email: decryptText(user.email_encrypted) };
}

export function createSession(userId: number): string {
  const db = getAuthDb();
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashValue(token);
  const now = nowSeconds();
  const expiresAt = now + SESSION_TTL_SECONDS;

  db.prepare<[number, string, number, number]>(
    'INSERT INTO sessions (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(userId, tokenHash, expiresAt, now);

  db.prepare<[number]>('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  return token;
}

export function revokeSession(token: string): void {
  const db = getAuthDb();
  db.prepare<[string]>('DELETE FROM sessions WHERE token_hash = ?').run(hashValue(token));
}

export function getSessionFromToken(token: string | undefined): AuthSession | null {
  if (!token) return null;

  const db = getAuthDb();
  const now = nowSeconds();

  const row = db
    .prepare<[string], DbSessionWithUserRow>(
      `SELECT s.user_id, s.expires_at, u.email_encrypted
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(hashValue(token));

  if (!row) return null;
  if (row.expires_at <= now) {
    revokeSession(token);
    return null;
  }

  return {
    user: {
      id: row.user_id,
      email: decryptText(row.email_encrypted),
    },
    expiresAt: row.expires_at,
  };
}
