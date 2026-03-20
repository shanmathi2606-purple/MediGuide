'use client';

import { motion } from 'framer-motion';

const FEATURES = [
  {
    title: 'Q&A Chat',
    description: 'Ask clinical questions and get evidence-based answers with source citations',
    indicator: 'bg-gradient-to-br from-amber-400 to-orange-500',
  },
  {
    title: 'Compare Guidelines',
    description: 'Side-by-side comparison of NCCN, ESMO, and Japanese guidelines',
    indicator: 'bg-gradient-to-br from-orange-400 to-amber-600',
  },
  {
    title: 'Treatment Pathways',
    description: 'Interactive flowcharts for stage-specific treatment decisions',
    indicator: 'bg-gradient-to-br from-teal-400 to-emerald-500',
  },
  {
    title: 'Dashboard',
    description: 'Track your queries, popular topics, and most referenced sources',
    indicator: 'bg-gradient-to-br from-rose-400 to-orange-500',
  },
];

export function FeaturesGrid() {
  return (
    <section className="py-24 px-6 bg-[var(--bg)]">
      <div className="max-w-6xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-4xl font-[family-name:var(--font-display)] font-semibold text-center mb-16 text-[var(--fg)]"
        >
          Everything You Need
        </motion.h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group relative p-8 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)] transition-all duration-300 hover:-translate-y-0.5"
            >
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl ${feature.indicator} shrink-0 opacity-90 group-hover:opacity-100 transition-opacity`} />
                <div>
                  <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-[var(--fg-secondary)] leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
