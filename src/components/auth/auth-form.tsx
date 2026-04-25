'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { clearCurrentUserCache } from '@/stores/current-user';

type Mode = 'login' | 'register';

type ApiResult = {
  error?: string;
};

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const redirectReason = searchParams.get('reason');
  const infoMessage =
    redirectReason === 'auth-required' ? 'Please login to view this page.' : null;

  async function submit() {
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const payload = (await response.json()) as ApiResult;
      if (!response.ok) {
        setError(payload.error || 'Authentication failed.');
        return;
      }

      const requestedPath = searchParams.get('next') || '/chat';
      const nextPath = requestedPath.startsWith('/') ? requestedPath : '/chat';
      clearCurrentUserCache();
      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Authentication request failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-md)]">
      <div className="mb-5 flex gap-2 rounded-xl border border-[var(--border)] p-1">
        <button
          type="button"
          onClick={() => setMode('login')}
          className="flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition"
          style={mode === 'login' ? { background: 'var(--accent-soft)', color: 'var(--accent)' } : { color: 'var(--fg-muted)' }}
        >
          Login
        </button>
        <button
          type="button"
          onClick={() => setMode('register')}
          className="flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition"
          style={mode === 'register' ? { background: 'var(--accent-soft)', color: 'var(--accent)' } : { color: 'var(--fg-muted)' }}
        >
          Create account
        </button>
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>

        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
            placeholder="At least 8 characters"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-400">
          {error}
        </p>
      )}

      {!error && infoMessage && (
        <p className="mt-3 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent)]">
          {infoMessage}
        </p>
      )}

      <button
        type="button"
        onClick={() => void submit()}
        disabled={busy}
        className="mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))', color: 'var(--on-accent)' }}
      >
        {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}
      </button>
    </div>
  );
}
