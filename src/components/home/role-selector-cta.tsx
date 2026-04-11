'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from '@/lib/gsap-init';
import { savePreferences, setOnboarded } from '@/stores/preferences';
import type { UserRole } from '@/types';

const ROLES: { value: UserRole; label: string; note: string }[] = [
  { value: 'doctor', label: 'Clinician', note: 'Full clinical framing with direct terminology.' },
  { value: 'researcher', label: 'Researcher', note: 'Evidence-oriented language with comparative nuance.' },
  { value: 'student', label: 'Student', note: 'Teaching-oriented structure without losing rigor.' },
  { value: 'patient', label: 'Patient', note: 'Plain language with the same evidence backbone.' },
];

export function RoleSelectorCTA() {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<UserRole>('doctor');

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.cta-copy > *',
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        },
      );

      gsap.fromTo(
        '.role-surface',
        { opacity: 0, y: 28, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.role-surface', start: 'top 85%', once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  function handleStart() {
    savePreferences({
      role: selected,
      mode: selected === 'patient' ? 'simplified' : 'clinical',
    });
    setOnboarded();
    router.push('/chat');
  }

  return (
    <section ref={sectionRef} className="px-6 pb-24 pt-10 md:pb-32">
      <div className="mx-auto max-w-7xl rounded-[2.75rem] border border-[var(--line-strong)] px-6 py-8 shadow-[var(--shadow-lg)] md:px-10 md:py-10" style={{ background: 'var(--panel-strong)' }}>
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <div className="cta-copy max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--accent-strong)]">
              Start Here
            </p>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-[-0.05em] text-[var(--fg)] md:text-6xl">
              Pick your role.
              <span className="block text-[var(--fg-soft)]">Get the same guidance in the right tone.</span>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-[var(--fg-secondary)]">
              Clinicians, researchers, students, and patients do not need the same wording. The
              evidence stays the same, but the explanation style adapts to the person reading it.
            </p>
          </div>

          <div className="role-surface rounded-[2.1rem] border border-[var(--line-strong)] p-5 shadow-[var(--shadow-md)] backdrop-blur-xl" style={{ background: 'var(--panel-strong)' }}>
            <div className="grid gap-3 md:grid-cols-2">
              {ROLES.map((role) => {
                const isSelected = selected === role.value;
                return (
                  <button
                    key={role.value}
                    type="button"
                    onClick={() => setSelected(role.value)}
                    className={`rounded-[1.45rem] border p-5 text-left transition duration-300 ${
                      isSelected
                        ? 'border-[var(--accent)]/35 shadow-[0_18px_45px_rgba(0,212,255,0.12)]'
                        : 'border-[var(--line-soft)] bg-[var(--bg-card)] hover:border-[var(--line-strong)]'
                    }`}
                    style={isSelected ? { background: 'var(--panel-contrast)' } : undefined}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-semibold text-[var(--fg)]">{role.label}</span>
                      <span
                        className={`h-3 w-3 rounded-full transition ${
                          isSelected ? 'bg-[var(--accent)] shadow-[0_0_18px_var(--accent-glow)]' : 'bg-[var(--line-strong)]'
                        }`}
                      />
                    </div>
                    <p className="mt-3 text-sm leading-7 text-[var(--fg-secondary)]">{role.note}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-4 rounded-[1.55rem] border border-[var(--line-soft)] bg-[var(--bg-card)] p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--fg-muted)]">
                  Ready To Explore
                </p>
                <p className="mt-2 text-sm leading-7 text-[var(--fg-secondary)]">
                  Launch the chat with a role-aware tone and the same citation-first product behavior.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStart}
                className="rounded-full bg-[var(--fg)] px-6 py-3 text-sm font-semibold text-[var(--bg-strong)] shadow-[0_20px_45px_rgba(15,23,42,0.16)] transition duration-300 hover:-translate-y-0.5"
              >
                Start Asking
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
