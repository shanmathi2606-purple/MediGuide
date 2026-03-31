'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap-init';

const QUESTIONS = [
  {
    text: 'Stage III treatment',
    full: 'What is recommended for stage III resectable gastric cancer?',
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    text: 'NCCN vs ESMO chemo',
    full: 'How do NCCN and ESMO differ on perioperative chemotherapy?',
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    ),
  },
  {
    text: 'HER2 testing',
    full: 'Explain HER2 testing in simple terms.',
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    ),
  },
  {
    text: 'Immunotherapy role',
    full: 'What role does immunotherapy play in advanced gastric cancer?',
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
  {
    text: 'TNM staging',
    full: 'Explain the AJCC TNM staging system for gastric cancer.',
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
      </svg>
    ),
  },
  {
    text: 'Palliative care timing',
    full: 'When is palliative care discussed in advanced disease?',
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    ),
  },
];

interface SuggestedQuestionsProps {
  onSelect: (question: string) => void;
}

export function SuggestedQuestions({ onSelect }: SuggestedQuestionsProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.sq-card', { opacity: 0, y: 16, scale: 0.95, duration: 0.4, stagger: 0.07, ease: 'power2.out', delay: 0.3 });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-xl">
      {QUESTIONS.map((q) => (
        <button
          key={q.text}
          type="button"
          onClick={() => onSelect(q.full)}
          className="sq-card group flex flex-col gap-2 rounded-xl border border-[var(--border)] px-3.5 py-3 text-left transition-all duration-200 hover:border-[var(--accent)]/30 hover:shadow-[0_0_20px_rgba(0,212,255,0.06)]"
          style={{ background: 'var(--bg-card)' }}
        >
          <span className="text-[var(--fg-muted)] group-hover:text-[var(--accent)] transition-colors">
            {q.icon}
          </span>
          <span className="text-xs font-medium text-[var(--fg-secondary)] group-hover:text-[var(--fg)] transition-colors leading-tight">
            {q.text}
          </span>
        </button>
      ))}
    </div>
  );
}
