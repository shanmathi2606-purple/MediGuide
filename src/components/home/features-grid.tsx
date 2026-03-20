'use client';

import { motion } from 'framer-motion';

const FEATURES = [
  {
    title: 'Q&A Chat',
    description: 'Ask clinical questions and get evidence-based answers with source citations',
    icon: '\u{1F4AC}',
    gradient: 'from-blue-500 to-cyan-500',
  },
  {
    title: 'Compare Guidelines',
    description: 'Side-by-side comparison of NCCN, ESMO, and Japanese guidelines',
    icon: '\u2696\uFE0F',
    gradient: 'from-purple-500 to-pink-500',
  },
  {
    title: 'Treatment Pathways',
    description: 'Interactive flowcharts for stage-specific treatment decisions',
    icon: '\u{1F52C}',
    gradient: 'from-emerald-500 to-teal-500',
  },
  {
    title: 'Dashboard',
    description: 'Track your queries, popular topics, and most referenced sources',
    icon: '\u{1F4CA}',
    gradient: 'from-amber-500 to-orange-500',
  },
];

export function FeaturesGrid() {
  return (
    <section className="py-24 px-6 bg-white dark:bg-gray-950">
      <div className="max-w-6xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-4xl font-bold text-center mb-16 text-gray-900 dark:text-white"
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
              className="group relative p-8 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 hover:border-gray-300 dark:hover:border-gray-700 transition-all duration-300"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center text-2xl mb-4`}>
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
