import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

let dbInstance: Database.Database | null = null;

function getDbPath(): string {
  const configured = process.env.AUTH_SQLITE_PATH?.trim();
  return configured || path.join(process.cwd(), 'data', 'auth', 'auth.db');
}

function initialize(db: Database.Database): void {
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email_hash TEXT UNIQUE NOT NULL,
      email_encrypted TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT UNIQUE NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title_encrypted TEXT NOT NULL,
      messages_encrypted TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_conversations_user_updated
      ON conversations(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS user_stats (
      user_id INTEGER PRIMARY KEY,
      payload_encrypted TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

export function getAuthDb(): Database.Database {
  if (dbInstance) return dbInstance;

  const filePath = getDbPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  dbInstance = new Database(filePath);
  initialize(dbInstance);
  return dbInstance;
}

export type DbUserRow = {
  id: number;
  email_hash: string;
  email_encrypted: string;
  password_hash: string;
  created_at: number;
  updated_at: number;
};

export type DbSessionWithUserRow = {
  user_id: number;
  email_encrypted: string;
  expires_at: number;
};

export type DbConversationRow = {
  id: string;
  user_id: number;
  title_encrypted: string;
  messages_encrypted: string;
  created_at: string;
  updated_at: string;
};

export type DbUserStatsRow = {
  user_id: number;
  payload_encrypted: string;
  updated_at: string;
};
