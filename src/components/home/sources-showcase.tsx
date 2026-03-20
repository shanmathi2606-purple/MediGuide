'use client';

import { motion } from 'framer-motion';

const SOURCES = [
  { name: 'NCCN', full: 'National Comprehensive Cancer Network', color: 'bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300' },
  { name: 'ESMO', full: 'European Society for Medical Oncology', color: 'bg-stone-100 dark:bg-stone-800/40 text-stone-700 dark:text-stone-300' },
  { name: 'JGCA', full: 'Japanese Gastric Cancer Association', color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-800 dark:text-orange-300' },
  { name: 'WHO', full: 'World Health Organization', color: 'bg-amber-100/70 dark:bg-amber-900/15 text-amber-700 dark:text-amber-400' },
  { name: 'AJCC', full: 'American Joint Committee on Cancer', color: 'bg-stone-50 dark:bg-stone-800/30 text-stone-600 dark:text-stone-400' },
  { name: 'PubMed', full: 'Peer-Reviewed Research', color: 'bg-amber-50/80 dark:bg-stone-800/50 text-stone-700 dark:text-stone-300' },
];

export function SourcesShowcase() {
  return (
    <section className="py-24 px-6 bg-[var(--bg-secondary)]">
      <div className="max-w-4xl mx-auto text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-4xl font-[family-name:var(--font-display)] font-semibold mb-4 text-[var(--fg)]"
        >
          Trusted Sources
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-[var(--fg-secondary)] mb-12"
        >
          Every answer is grounded in peer-reviewed clinical guidelines
        </motion.p>
        <div className="flex flex-wrap justify-center gap-4">
          {SOURCES.map((source, i) => (
            <motion.div
              key={source.name}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className={`${source.color} px-6 py-3 rounded-lg font-medium text-sm border border-[var(--border)]`}
            >
              <span className="font-bold">{source.name}</span>
              <span className="hidden sm:inline ml-1 opacity-70">&mdash; {source.full}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
