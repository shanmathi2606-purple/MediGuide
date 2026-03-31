'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap-init';

interface StatsCounterProps {
  label: string;
  value: number;
  hint: string;
}

export function StatsCounter({ label, value, hint }: StatsCounterProps) {
  const numRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!numRef.current) return;

    const proxy = { val: 0 };
    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        val: value,
        duration: 1.4,
        ease: 'power2.out',
        onUpdate() {
          if (numRef.current) {
            numRef.current.textContent = Math.round(proxy.val).toString();
          }
        },
      });
    });

    return () => ctx.revert();
  }, [value]);

  return (
    <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-glow)]">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--fg-muted)]">{label}</p>
      <p ref={numRef} className="mt-3 text-4xl font-semibold text-[var(--accent)]">0</p>
      <p className="mt-2 text-sm text-[var(--fg-secondary)]">{hint}</p>
    </div>
  );
}
