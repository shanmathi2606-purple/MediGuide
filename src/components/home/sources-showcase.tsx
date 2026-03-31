'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap-init';

const TRUST_ITEMS = [
  { short: 'NCCN', detail: 'Decision support anchored to named guideline blocks.' },
  { short: 'ESMO', detail: 'Comparative oncology recommendations surfaced side by side.' },
  { short: 'JGCA', detail: 'Regional guidance retained as first-class evidence, not an afterthought.' },
  { short: 'WHO', detail: 'Classification context available where pathology framing matters.' },
];

const FLOW = [
  { step: '01', title: 'Retrieve', body: 'Bring back the most relevant chunks instead of flooding the model with whole documents.' },
  { step: '02', title: 'Rerank', body: 'Score relevance so the answer is built from the strongest context, not just nearest vectors.' },
  { step: '03', title: 'Respond', body: 'Stream the answer while preserving source grounding, user role, and explanation mode.' },
  { step: '04', title: 'Inspect', body: 'Open citations, compare guidance, and trace pathways without leaving the product language.' },
];

export function SourcesShowcase() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.trust-intro > *',
        { opacity: 0, y: 26 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 76%', once: true },
        },
      );

      gsap.fromTo(
        '.trust-card, .flow-card',
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.trust-grid', start: 'top 84%', once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="px-6 py-20 md:py-28">
      <div className="mx-auto max-w-7xl rounded-[2.5rem] border border-[var(--line-strong)] bg-[linear-gradient(180deg,rgba(15,22,41,0.88),rgba(12,18,32,0.94))] px-6 py-8 shadow-[0_30px_80px_rgba(0,0,0,0.24)] md:px-10 md:py-10">
        <div className="trust-intro max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--accent-strong)]">
            Evidence Layer
          </p>
          <h2 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-[-0.05em] text-[var(--fg)] md:text-5xl">
            Built to show where the answer came from.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-8 text-[var(--fg-secondary)]">
            GastroGuide AI retrieves guideline evidence, ranks the strongest context, and keeps the
            response tied to visible citations instead of opaque output.
          </p>
        </div>

        <div className="trust-grid mt-12 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="grid gap-4">
            {TRUST_ITEMS.map((item) => (
              <div
                key={item.short}
                className="trust-card rounded-[1.7rem] border border-[var(--line-strong)] bg-[rgba(15,22,41,0.8)] p-5 shadow-[0_18px_40px_rgba(0,0,0,0.18)]"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--line-soft)] bg-[var(--bg-card)] text-sm font-semibold tracking-[0.16em] text-[var(--fg)]">
                    {item.short}
                  </div>
                  <p className="text-sm leading-7 text-[var(--fg-secondary)]">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[2rem] border border-[var(--line-strong)] bg-[linear-gradient(180deg,rgba(15,22,41,0.84),rgba(19,27,51,0.9))] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--fg-muted)]">
                  How It Thinks
                </p>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.04em] text-[var(--fg)]">
                  From retrieval to answer, in a sequence you can inspect.
                </h3>
              </div>
              <div className="hidden h-12 w-12 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--glass)] text-[var(--accent)] md:flex">
                +
              </div>
            </div>

            <div className="mt-8 space-y-4">
              {FLOW.map((item) => (
                <div
                  key={item.step}
                  className="flow-card grid gap-4 rounded-[1.4rem] border border-[var(--line-soft)] bg-[var(--bg-card)] p-4 md:grid-cols-[auto_1fr]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-sm font-semibold text-[var(--fg)]">
                    {item.step}
                  </div>
                  <div>
                    <h4 className="text-base font-semibold text-[var(--fg)]">{item.title}</h4>
                    <p className="mt-2 text-sm leading-7 text-[var(--fg-secondary)]">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
