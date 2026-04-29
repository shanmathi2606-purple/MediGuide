'use client';

import { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import type { Specialty } from '@/types';

interface QuestionTemplate {
  text: string;
  full: string;
  icon: ReactNode;
}

const COMMON_ICONS = {
  doc: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  compare: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
  ),
  test: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
    </svg>
  ),
  shield: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
  list: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
    </svg>
  ),
  heart: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  ),
};

const GASTRIC_QUESTIONS: QuestionTemplate[] = [
  {
    text: 'Stage III treatment',
    full: 'What is recommended for stage III resectable gastric cancer?',
    icon: COMMON_ICONS.doc,
  },
  {
    text: 'NCCN vs ESMO chemo',
    full: 'How do NCCN and ESMO differ on perioperative chemotherapy?',
    icon: COMMON_ICONS.compare,
  },
  {
    text: 'HER2 testing',
    full: 'Explain HER2 testing in simple terms.',
    icon: COMMON_ICONS.test,
  },
  {
    text: 'Immunotherapy role',
    full: 'What role does immunotherapy play in advanced gastric cancer?',
    icon: COMMON_ICONS.shield,
  },
  {
    text: 'TNM staging',
    full: 'Explain the AJCC TNM staging system for gastric cancer.',
    icon: COMMON_ICONS.list,
  },
  {
    text: 'Palliative timing',
    full: 'When is palliative care discussed in advanced gastric cancer?',
    icon: COMMON_ICONS.heart,
  },
];

const GENERAL_QUESTIONS: QuestionTemplate[] = [
  {
    text: 'Anaesthesia monitoring',
    full: 'What does NICE HTG292 recommend for depth of anaesthesia monitoring?',
    icon: COMMON_ICONS.doc,
  },
  {
    text: 'Compare NICE HTGs',
    full: 'Compare the key clinical use cases of HTG292 and HTG607.',
    icon: COMMON_ICONS.compare,
  },
  {
    text: 'Device adoption criteria',
    full: 'What evidence should be checked before adopting a new monitoring device?',
    icon: COMMON_ICONS.test,
  },
  {
    text: 'Perioperative safety',
    full: 'How can inadvertent perioperative hypothermia be reduced based on NICE guidance?',
    icon: COMMON_ICONS.shield,
  },
  {
    text: 'ICU sedation pathway',
    full: 'Outline a guideline-backed ICU sedation decision pathway using Sedaconda ACD-S context.',
    icon: COMMON_ICONS.list,
  },
  {
    text: 'Evidence gaps',
    full: 'Where is current guideline evidence limited, and what confirmatory checks should teams add?',
    icon: COMMON_ICONS.heart,
  },
];

interface SuggestedQuestionsProps {
  specialty: Specialty;
  onSelect: (question: string) => void;
}

export function SuggestedQuestions({ specialty, onSelect }: SuggestedQuestionsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const questions = useMemo(
    () => (specialty === 'general' ? GENERAL_QUESTIONS : GASTRIC_QUESTIONS),
    [specialty],
  );

  return (
    <div ref={ref} className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-xl">
      {questions.map((q) => (
        <button
          key={q.text}
          type="button"
          onClick={() => onSelect(q.full)}
          className="sq-card group flex flex-col gap-2 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 hover:border-[var(--accent)]/40 hover:shadow-[0_0_20px_rgba(0,212,255,0.08)]"
          style={{
            background: 'color-mix(in srgb, var(--bg-card) 92%, var(--accent-soft) 8%)',
            borderColor: 'color-mix(in srgb, var(--border) 80%, var(--accent) 20%)',
          }}
        >
          <span className="text-[var(--fg-secondary)] group-hover:text-[var(--accent)] transition-colors">
            {q.icon}
          </span>
          <span className="text-xs font-semibold text-[var(--fg)] group-hover:text-[var(--accent-strong)] transition-colors leading-tight text-wrap-anywhere">
            {q.text}
          </span>
        </button>
      ))}
    </div>
  );
}
