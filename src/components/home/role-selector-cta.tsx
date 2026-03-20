'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { savePreferences, setOnboarded } from '@/stores/preferences';
import type { UserRole } from '@/types';

const ROLES: { value: UserRole; label: string; description: string; icon: string }[] = [
  { value: 'doctor', label: 'Clinician', description: 'Full clinical terminology', icon: '\u{1FA7A}' },
  { value: 'researcher', label: 'Researcher', description: 'Evidence-focused detail', icon: '\u{1F52C}' },
  { value: 'student', label: 'Student', description: 'Educational with context', icon: '\u{1F4DA}' },
  { value: 'patient', label: 'Patient', description: 'Plain language answers', icon: '\u{1FAF6}' },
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
    <section className="py-24 px-6 bg-white dark:bg-gray-950">
      <div className="max-w-2xl mx-auto text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-4xl font-bold mb-4 text-gray-900 dark:text-white"
        >
          How Should I Respond?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-gray-600 dark:text-gray-400 mb-10"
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
              className={`p-5 rounded-xl border-2 transition-all text-left ${
                selected === role.value
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                  : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
              }`}
            >
              <span className="text-2xl">{role.icon}</span>
              <h3 className="font-semibold text-gray-900 dark:text-white mt-2">{role.label}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{role.description}</p>
            </motion.button>
          ))}
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleStart}
          disabled={!selected}
          className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-blue-500/25 transition-all"
        >
          Start Asking
        </motion.button>
      </div>
    </section>
  );
}
