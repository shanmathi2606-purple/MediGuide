'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { savePreferences, setOnboarded } from '@/stores/preferences';
import type { UserRole } from '@/types';

const ROLES: { value: UserRole; label: string; description: string; abbr: string }[] = [
  { value: 'doctor', label: 'Clinician', description: 'Full clinical terminology', abbr: 'MD' },
  { value: 'researcher', label: 'Researcher', description: 'Evidence-focused detail', abbr: 'PhD' },
  { value: 'student', label: 'Student', description: 'Educational with context', abbr: 'Edu' },
  { value: 'patient', label: 'Patient', description: 'Plain language answers', abbr: 'Pt' },
];

export function RoleSelectorCTA() {
  const [selected, setSelected] = useState<UserRole | null>(null);
  const router = useRouter();

  const handleStart = () => {
    if (!selected) return;
    savePreferences({ role: selected, mode: selected === 'patient' ? 'simplified' : 'clinical' });
    setOnboarded();
    router.push('/chat');
  };

  return (
    <section className="py-24 px-6 bg-[var(--bg)]">
      <div className="max-w-2xl mx-auto text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-4xl font-[family-name:var(--font-display)] font-semibold mb-4 text-[var(--fg)]"
        >
          How Should I Respond?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-[var(--fg-secondary)] mb-10"
        >
          Select your role so answers match your level of expertise
        </motion.p>
        <div className="grid grid-cols-2 gap-4 mb-8">
          {ROLES.map((role) => (
            <motion.button
              key={role.value}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelected(role.value)}
              className={`p-5 rounded-2xl border-2 transition-all duration-200 text-left ${
                selected === role.value
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-glow)]'
                  : 'border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--bg-card)]'
              }`}
            >
              <span className={`inline-flex items-center justify-center w-9 h-9 rounded-lg text-xs font-bold tracking-wide ${
                selected === role.value
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg-secondary)] text-[var(--fg-muted)]'
              }`}>
                {role.abbr}
              </span>
              <h3 className="font-semibold text-[var(--fg)] mt-3">{role.label}</h3>
              <p className="text-sm text-[var(--fg-muted)] mt-0.5">{role.description}</p>
            </motion.button>
          ))}
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleStart}
          disabled={!selected}
          className="px-8 py-4 bg-[var(--accent)] text-white font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--accent-hover)] hover:shadow-[var(--shadow-glow)] transition-all duration-200"
        >
          Start Asking
        </motion.button>
      </div>
    </section>
  );
}
