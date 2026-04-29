'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from './theme-provider';
import { motion } from 'framer-motion';
import { gsap, ScrollTrigger } from '@/lib/gsap-init';
import { clearCurrentUserCache } from '@/stores/current-user';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/chat', label: 'Q&A' },
  { href: '/diagnosis', label: 'Diagnosis' },
  { href: '/compare', label: 'Compare' },
  { href: '/pathways', label: 'Pathways' },
  { href: '/metrics', label: 'Metrics' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const currentTheme = hydrated ? theme : 'dark';
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const response = await fetch('/api/auth/session', { method: 'GET', cache: 'no-store' });
        const payload = (await response.json()) as { authenticated?: boolean; user?: { email?: string } };
        if (!alive) return;
        setAuthEmail(payload.authenticated ? payload.user?.email || null : null);
      } catch {
        if (alive) setAuthEmail(null);
      } finally {
        if (alive) setAuthLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [pathname]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    clearCurrentUserCache();
    setAuthEmail(null);
    window.location.assign('/login?reason=signed-out');
  }

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const ctx = gsap.context(() => {
      const showAnim = gsap
        .from(navEl, {
          yPercent: -100,
          paused: true,
          duration: 0.25,
          ease: 'power2.out',
        })
        .progress(1);

      ScrollTrigger.create({
        start: 'top top',
        end: 'max',
        onUpdate: (self) => {
          if (self.direction === -1) {
            showAnim.play();
          } else {
            showAnim.reverse();
          }
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <nav
      ref={navRef}
      className="fixed top-0 left-0 right-0 z-50 bg-[var(--glass)] backdrop-blur-xl border-b border-[var(--glass-border)]"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-2">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div
            className="relative w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
              boxShadow: '0 0 16px var(--accent-glow)',
            }}
          >
            <span className="relative z-10 text-[var(--on-accent)] text-sm font-bold tracking-tight">G</span>
            {/* Subtle inner glow overlay */}
            <div className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white/10" />
          </div>
          <span className="font-[family-name:var(--font-display)] font-semibold text-[var(--fg)] hidden sm:inline text-lg tracking-tight">
            MediGuide
          </span>
        </Link>

        {/* Nav Links */}
        <div className="flex items-center gap-1 min-w-0">
          <div className="flex items-center gap-1 overflow-x-auto whitespace-nowrap no-scrollbar min-w-0">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="relative px-2.5 py-2 text-xs md:text-sm font-medium transition-colors shrink-0"
              >
                <span
                  className={`relative z-10 ${
                    isActive
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {link.label}
                </span>
                {isActive && (
                  <motion.div
                    layoutId="nav-underline"
                    className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[var(--accent)]"
                    style={{ boxShadow: '0 1px 8px var(--accent-glow)' }}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            );
          })}
          </div>

          {authLoaded && (
            authEmail ? (
              <>
                <span
                  className="ml-2 hidden max-w-[220px] truncate rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-secondary)] md:inline"
                  title={authEmail}
                >
                  {authEmail}
                </span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="ml-2 rounded-xl border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-secondary)] transition hover:border-[var(--accent)]/40 hover:text-[var(--accent)] shrink-0"
                  title={authEmail}
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="ml-2 rounded-xl border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-secondary)] transition hover:border-[var(--accent)]/40 hover:text-[var(--accent)] shrink-0"
              >
                Login
              </Link>
            )
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-[var(--fg-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-all duration-200 shrink-0"
            aria-label={`Switch to ${currentTheme === 'light' ? 'dark' : 'light'} mode`}
          >
            {currentTheme === 'light' ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}
