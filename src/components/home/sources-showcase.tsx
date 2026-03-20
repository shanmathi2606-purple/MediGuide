'use client';

import { motion } from 'framer-motion';

const SOURCES = [
  { name: 'NCCN', full: 'National Comprehensive Cancer Network', color: 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300' },
  { name: 'ESMO', full: 'European Society for Medical Oncology', color: 'bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300' },
  { name: 'JGCA', full: 'Japanese Gastric Cancer Association', color: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300' },
  { name: 'WHO', full: 'World Health Organization', color: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300' },
  { name: 'AJCC', full: 'American Joint Committee on Cancer', color: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300' },
  { name: 'PubMed', full: 'Peer-Reviewed Research', color: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300' },
];

export function SourcesShowcase() {
  return (
    <section className="py-24 px-6 bg-gray-50 dark:bg-gray-900/50">
      <div className="max-w-4xl mx-auto text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-4xl font-bold mb-4 text-gray-900 dark:text-white"
        >
          Trusted Sources
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-gray-600 dark:text-gray-400 mb-12"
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
              className={`${source.color} px-6 py-3 rounded-full font-medium text-sm`}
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
