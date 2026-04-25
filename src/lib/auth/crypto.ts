import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const AES_ALGO = 'aes-256-gcm';

function decodeKey(raw: string): Buffer {
  const trimmed = raw.trim();
  if (/^[a-fA-F0-9]{64}$/.test(trimmed)) return Buffer.from(trimmed, 'hex');

  const normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
}

function getEncryptionKey(): Buffer {
  const envKey = process.env.AUTH_ENCRYPTION_KEY?.trim();
  if (!envKey) {
    throw new Error('AUTH_ENCRYPTION_KEY is missing. Set it in .env.local as a 32-byte base64 or 64-char hex key.');
  }

  const key = decodeKey(envKey);
  if (key.length !== 32) {
    throw new Error('AUTH_ENCRYPTION_KEY must decode to exactly 32 bytes.');
  }
  return key;
}

export function hashValue(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64);
  return `${salt.toString('hex')}:${derived.toString('hex')}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [saltHex, hashHex] = storedHash.split(':');
  if (!saltHex || !hashHex) return false;

  const salt = Buffer.from(saltHex, 'hex');
  const expected = Buffer.from(hashHex, 'hex');
  const candidate = scryptSync(password, salt, expected.length);

  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function encryptText(plainText: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv(AES_ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${tag.toString('hex')}.${encrypted.toString('hex')}`;
}

export function decryptText(payload: string): string {
  const [ivHex, tagHex, bodyHex] = payload.split('.');
  if (!ivHex || !tagHex || !bodyHex) throw new Error('Invalid encrypted payload format.');

  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');
  const body = Buffer.from(bodyHex, 'hex');

  const decipher = createDecipheriv(AES_ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
