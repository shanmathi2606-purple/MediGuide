'use client';

import { motion, useScroll } from 'framer-motion';

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 w-1 h-32 bg-gray-300/30 dark:bg-gray-700/30 rounded-full overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1 }}
    >
      <motion.div
        className="w-full bg-gradient-to-b from-blue-500 to-purple-500 rounded-full origin-top"
        style={{ scaleY: scrollYProgress, height: '100%' }}
      />
    </motion.div>
  );
}
