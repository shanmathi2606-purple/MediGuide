'use client';

import { useEffect, useRef, useState } from 'react';
import type { StoredConversation, UserRole } from '@/types';
import { gsap } from '@/lib/gsap-init';

interface ConversationSidebarProps {
  activeId: string;
  conversations: StoredConversation[];
  role: UserRole;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRoleChange: (role: UserRole) => void;
}

const ROLE_ICONS: Record<UserRole, string> = {
  patient: 'P',
  student: 'S',
  researcher: 'R',
  doctor: 'D',
};

export function ConversationSidebar({
  activeId,
  conversations,
  role,
  onNew,
  onSelect,
  onRoleChange,
}: ConversationSidebarProps) {
  const logoRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!logoRef.current) return;
    const ctx = gsap.context(() => {
      // Animate the DNA rings
      gsap.to('.dna-ring-1', { rotation: 360, duration: 12, repeat: -1, ease: 'none' });
      gsap.to('.dna-ring-2', { rotation: -360, duration: 18, repeat: -1, ease: 'none' });
      // Pulse the core
      gsap.to('.logo-core', {
        boxShadow: '0 0 20px rgba(0,212,255,0.4), 0 0 40px rgba(0,212,255,0.1)',
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut',
      });
    }, logoRef);
    return () => ctx.revert();
  }, []);

  const filtered = search.trim()
    ? conversations.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
    : conversations;

  const totalQuestions = conversations.reduce((acc, c) => acc + c.messages.filter((m) => m.role === 'user').length, 0);

  return (
    <aside
      className="flex h-full w-full max-w-xs flex-col px-4 pb-4 pt-1"
      style={{
        background: 'var(--bg-secondary)',
      }}
    >
      {/* ── Logo / Branding ── */}
      <div ref={logoRef} className="mb-3 flex flex-col items-center pt-0">
        <div className="relative w-16 h-16 mb-3">
          {/* Outer spinning ring */}
          <div
            className="dna-ring-1 absolute inset-0 rounded-full"
            style={{
              border: '1.5px solid transparent',
              borderTopColor: 'var(--accent)',
              borderBottomColor: 'var(--accent2)',
              opacity: 0.5,
            }}
          />
          {/* Inner spinning ring (reverse) */}
          <div
            className="dna-ring-2 absolute inset-[6px] rounded-full"
            style={{
              border: '1.5px solid transparent',
              borderLeftColor: 'var(--accent)',
              borderRightColor: 'rgba(139,92,246,0.5)',
              opacity: 0.6,
            }}
          />
          {/* Core icon */}
          <div
            className="logo-core absolute inset-[14px] rounded-full flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(139,92,246,0.1))',
              border: '1px solid rgba(0,212,255,0.2)',
              boxShadow: '0 0 12px rgba(0,212,255,0.2)',
            }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth={1.5}>
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" strokeOpacity={0.3} />
              <path d="M8 12h8M12 8v8" strokeLinecap="round" />
              <circle cx="12" cy="12" r="3" strokeOpacity={0.6} />
            </svg>
          </div>
        </div>
        <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-[var(--fg)]">
          GastroGuide
        </h2>
        <p className="text-[10px] text-[var(--fg-muted)] tracking-[0.3em] uppercase">Clinical AI</p>

        {/* Quick stats */}
        <div className="flex gap-4 mt-3 text-center">
          <div>
            <p className="text-sm font-semibold text-[var(--accent)]">{conversations.length}</p>
            <p className="text-[9px] text-[var(--fg-muted)] uppercase tracking-wider">Chats</p>
          </div>
          <div className="w-px bg-[var(--border)]" />
          <div>
            <p className="text-sm font-semibold text-[var(--accent2)]">{totalQuestions}</p>
            <p className="text-[9px] text-[var(--fg-muted)] uppercase tracking-wider">Queries</p>
          </div>
        </div>
      </div>

      {/* ── Divider ── */}
      <div className="relative mb-4">
        <div className="h-px bg-gradient-to-r from-transparent via-[var(--accent)]/20 to-transparent" />
      </div>

      {/* ── Role selector ── */}
      <div className="mb-4">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--fg-muted)]">Audience</p>
        <div className="grid grid-cols-4 gap-1.5">
          {(['patient', 'student', 'researcher', 'doctor'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRoleChange(r)}
              className={`flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-medium transition-all duration-200 ${
                role === r
                  ? 'text-[var(--accent)] border-[var(--accent)]/30'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-secondary)] hover:bg-[var(--bg-card)]'
              }`}
              style={
                role === r
                  ? {
                      background: 'rgba(0,212,255,0.06)',
                      border: '1px solid rgba(0,212,255,0.2)',
                      boxShadow: '0 0 10px rgba(0,212,255,0.08)',
                    }
                  : { border: '1px solid var(--border)' }
              }
            >
              <span
                className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold"
                style={
                  role === r
                    ? { background: 'linear-gradient(135deg, var(--accent), var(--accent2))', color: 'var(--on-accent)' }
                    : { background: 'var(--bg-card)', color: 'var(--fg-muted)' }
                }
              >
                {ROLE_ICONS[r]}
              </span>
              <span className="capitalize">{r}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── New + Search ── */}
      <div className="mb-3 flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onNew}
          className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 hover:shadow-[0_0_14px_var(--accent-glow)] shrink-0"
          style={{
            background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
            color: 'var(--on-accent)',
          }}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New
        </button>
        <div
          className="min-w-0 flex-1 flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-2.5 py-2 transition-colors focus-within:border-[var(--accent)]/40"
          style={{ background: 'var(--bg-card)' }}
        >
          <svg className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="min-w-0 flex-1 bg-transparent text-xs text-[var(--fg)] outline-none placeholder:text-[var(--fg-muted)]"
          />
        </div>
      </div>

      {/* ── Conversation list ── */}
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] px-4 py-6 text-center">
            <svg className="w-8 h-8 mx-auto mb-2 text-[var(--fg-muted)] opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="text-xs text-[var(--fg-muted)]">
              {search ? 'No matches found' : 'Start a conversation'}
            </p>
          </div>
        ) : (
          filtered.map((conversation) => {
            const isActive = conversation.id === activeId;
            const msgCount = conversation.messages.length;
            const lastMsg = conversation.messages[conversation.messages.length - 1];
            const preview = lastMsg?.content.slice(0, 60);

            return (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onSelect(conversation.id)}
                className={`group w-full min-w-0 rounded-xl px-3 py-3 text-left transition-all duration-200 ${
                  isActive
                    ? 'border border-[var(--accent)]/35 text-[var(--accent)]'
                    : 'border border-transparent text-[var(--fg-secondary)] hover:border-[var(--border)] hover:bg-[var(--bg-card)]'
                }`}
                style={
                  isActive
                    ? {
                        background: 'color-mix(in srgb, var(--accent-soft) 78%, var(--bg-card))',
                        boxShadow: '0 0 16px color-mix(in srgb, var(--accent) 20%, transparent)',
                      }
                    : undefined
                }
              >
                <p className="line-clamp-1 text-sm font-medium text-wrap-anywhere">{conversation.title}</p>
                {preview && (
                  <p className="line-clamp-1 mt-1 text-[11px] text-[var(--fg-muted)] opacity-75 text-wrap-anywhere">{preview}...</p>
                )}
                <div className="flex items-center gap-2 mt-1.5">
                  <span className={`text-[10px] ${isActive ? 'text-[var(--accent)] opacity-70' : 'text-[var(--fg-muted)]'}`}>
                    {new Date(conversation.updatedAt).toLocaleDateString()}
                  </span>
                  <span className="text-[10px] text-[var(--fg-muted)] opacity-50">{msgCount} msgs</span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* ── Footer ── */}
      <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2 text-[10px] text-[var(--fg-muted)]">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Vector DB status shown in dashboard</span>
        </div>
      </div>
    </aside>
  );
}
