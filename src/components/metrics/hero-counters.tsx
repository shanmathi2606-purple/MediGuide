'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap-init';

interface HeroCountersProps {
  ragAccuracy: number;
  nonRagAccuracy: number;
  avgRagTime: number;
  avgNonRagTime: number;
  citationCoverage: number;
}

export function HeroCounters({ ragAccuracy, nonRagAccuracy, avgRagTime, avgNonRagTime, citationCoverage }: HeroCountersProps) {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-counter',
        { opacity: 0, y: 30, scale: 0.95 },
        {
          opacity: 1, y: 0, scale: 1,
          duration: 0.7, stagger: 0.1, ease: 'power3.out',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 85%', once: true },
        },
      );

      sectionRef.current!.querySelectorAll<HTMLElement>('.counter-value').forEach((el) => {
        const target = parseFloat(el.getAttribute('data-target') || '0');
        const isTime = el.getAttribute('data-type') === 'time';
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.5,
          ease: 'power2.out',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 85%', once: true },
          onUpdate() {
            el.textContent = isTime ? `${obj.val.toFixed(1)}s` : `${obj.val.toFixed(1)}%`;
          },
        });
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [ragAccuracy, nonRagAccuracy, avgRagTime, avgNonRagTime, citationCoverage]);

  const cards = [
    { label: 'RAG Accuracy', value: ragAccuracy, color: 'var(--accent)', type: 'pct' as const },
    { label: 'Non-RAG Accuracy', value: nonRagAccuracy, color: 'var(--accent2)', type: 'pct' as const },
    { label: 'Avg Response Time', value: avgRagTime / 1000, color: '#10b981', type: 'time' as const, subtitle: `vs ${(avgNonRagTime / 1000).toFixed(1)}s non-RAG` },
    { label: 'Citation Coverage', value: citationCoverage, color: '#f59e0b', type: 'pct' as const },
  ];

  return (
    <div ref={sectionRef} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="hero-counter rounded-2xl border border-[var(--border)] p-6 text-center"
          style={{ background: 'var(--bg-card)', boxShadow: `0 0 30px color-mix(in srgb, ${card.color} 10%, transparent)` }}
        >
          <div
            className="counter-value text-4xl font-bold font-[family-name:var(--font-display)]"
            data-target={card.value}
            data-type={card.type === 'time' ? 'time' : 'pct'}
            style={{ color: card.color }}
          >
            0
          </div>
          <div className="mt-2 text-xs text-[var(--fg-muted)] font-medium uppercase tracking-wider">
            {card.label}
          </div>
          {card.subtitle && (
            <div className="mt-1 text-[10px] text-[var(--fg-muted)] opacity-60">{card.subtitle}</div>
          )}
        </div>
      ))}
    </div>
  );
}
