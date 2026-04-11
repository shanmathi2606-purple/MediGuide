'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap-init';

export function TypingIndicator() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const dots = ref.current.querySelectorAll('.typing-dot');
    const ctx = gsap.context(() => {
      gsap.fromTo(
        dots,
        { y: 0, opacity: 0.4 },
        {
          y: -6,
          opacity: 1,
          duration: 0.4,
          stagger: { each: 0.15, repeat: -1, yoyo: true },
          ease: 'power2.inOut',
        },
      );
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="flex items-center gap-2 py-4">
      <div
        className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', color: 'var(--on-accent)' }}
      >
        G
      </div>
      <div className="flex items-center gap-1 rounded-2xl px-4 py-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <span className="typing-dot w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
        <span className="typing-dot w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
        <span className="typing-dot w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
      </div>
      <span className="text-[10px] text-[var(--fg-muted)] animate-pulse">Analyzing sources...</span>
    </div>
  );
}
