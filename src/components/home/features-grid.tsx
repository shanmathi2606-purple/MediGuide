'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from '@/lib/gsap-init';

const FEATURES = [
  {
    title: 'Chat With Citations',
    label: 'Ask',
    href: '/chat',
    previewType: 'chat' as const,
    description:
      'Question medical guidance in natural language and keep every answer attached to named sources, sections, and page context.',
  },
  {
    title: 'Compare Guideline Logic',
    label: 'Compare',
    href: '/compare',
    previewType: 'compare' as const,
    description:
      'Put NICE and specialty guidelines beside each other so agreement, nuance, and divergence are visible immediately.',
  },
  {
    title: 'Run Diagnosis Assessment',
    label: 'Diagnose',
    href: '/diagnosis',
    previewType: 'diagnosis' as const,
    description:
      'Capture symptoms, rank differential diagnoses with confidence, and plan confirmatory workup before moving to treatment pathways.',
  },
  {
    title: 'Trace Treatment Pathways',
    label: 'Map',
    href: '/pathways',
    previewType: 'pathways' as const,
    description:
      'Move through decision pathways like a guided instrument panel instead of reading fragmented PDFs in parallel.',
  },
  {
    title: 'Keep Local Insight',
    label: 'Review',
    href: '/dashboard',
    previewType: 'dashboard' as const,
    description:
      'See what you asked, which topics surfaced, and what sources were cited without shipping analytics to a third-party tool.',
  },
];

/* ── Preview sub-components ── */

function ChatPreview() {
  return (
    <div className="rounded-[1.5rem] border border-[var(--line-soft)] bg-[var(--bg-card)] p-5">
      <div className="flex gap-3">
        {/* AI avatar */}
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/30">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4z" />
            <path d="M18 14a6 6 0 0 1-12 0" />
            <path d="M12 20v2" />
          </svg>
        </div>
        {/* Message bubble */}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] leading-[1.65] text-[var(--fg-secondary)]">
            &ldquo;Guideline evidence supports depth-of-anaesthesia monitoring for selected operative workflows&hellip;&rdquo;{' '}
            <span className="ml-0.5 inline-flex gap-1 align-middle">
              <span className="rounded bg-[var(--accent)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">1</span>
              <span className="rounded bg-[var(--accent2)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent2)]">2</span>
            </span>
          </p>
          {/* Source badges */}
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[var(--accent)]">
              NICE HTG292
            </span>
            <span className="rounded-full border border-[var(--accent2)]/20 bg-[var(--accent2-soft)] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[var(--accent2)]">
              NICE HTG607
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ComparePreview() {
  const cols = [
    { guideline: 'NICE-1', value: 'Recommend monitor use', color: 'var(--accent)' },
    { guideline: 'NICE-2', value: 'Conditional adoption', color: 'var(--accent2)' },
    { guideline: 'NICE-3', value: 'Use with safeguards', color: 'var(--amber)' },
  ];
  return (
    <div className="rounded-[1.5rem] border border-[var(--line-soft)] bg-[var(--bg-card)] p-5">
      <div className="grid grid-cols-3 gap-2">
        {cols.map((col) => (
          <div key={col.guideline} className="flex flex-col">
            <span
              className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.2em]"
              style={{ color: col.color }}
            >
              {col.guideline}
            </span>
            <div
              className="flex-1 rounded-xl border px-3 py-2.5 text-center text-[11px] leading-snug text-[var(--fg-secondary)]"
              style={{
                borderColor: `color-mix(in srgb, ${col.color} 25%, transparent)`,
                background: `color-mix(in srgb, ${col.color} 6%, transparent)`,
              }}
            >
              {col.value}
            </div>
          </div>
        ))}
      </div>
      {/* Agreement indicator */}
      <div className="mt-3 flex items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-full bg-[#34d399]" />
        <span className="text-[11px] font-medium text-[var(--fg-muted)]">
          Agreement with nuance
        </span>
      </div>
    </div>
  );
}

function PathwaysPreview() {
  const nodeStyle =
    'flex items-center justify-center rounded-lg border border-[var(--line-soft)] bg-[var(--bg-secondary)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-secondary)] whitespace-nowrap';
  const lineH = 'h-px flex-1 bg-[var(--accent)]/40';
  const lineV = 'w-px bg-[var(--accent2)]/40';

  return (
    <div className="rounded-[1.5rem] border border-[var(--line-soft)] bg-[var(--bg-card)] p-5">
      {/* Main row */}
      <div className="flex items-center gap-0">
        <div className={nodeStyle} style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)' }}>Dx</div>
        <div className={lineH} />
        <div className={nodeStyle} style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)' }}>Stage</div>
        <div className={lineH} />
        <div className={nodeStyle} style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)' }}>Surgery</div>
        <div className={lineH} />
        <div className={nodeStyle} style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)' }}>F/U</div>
      </div>
      {/* Branch to Chemo */}
      <div className="flex items-stretch pl-[calc(50%-2.5rem)]">
        <div className="flex flex-col items-center">
          <div className={`${lineV} h-4`} />
          <div className={nodeStyle} style={{ borderColor: 'color-mix(in srgb, var(--accent2) 35%, transparent)' }}>
            Chemo
          </div>
        </div>
      </div>
      {/* Legend */}
      <div className="mt-3 flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-4 rounded-full bg-[var(--accent)]/50" />
          <span className="text-[10px] text-[var(--fg-muted)]">Primary</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-4 rounded-full bg-[var(--accent2)]/50" />
          <span className="text-[10px] text-[var(--fg-muted)]">Adjunct</span>
        </div>
      </div>
    </div>
  );
}

function DiagnosisPreview() {
  const bars = [
    { label: 'Primary diagnosis candidate', value: 72, color: 'var(--accent)' },
    { label: 'Alternative differential', value: 44, color: 'var(--accent2)' },
    { label: 'Lower-probability condition', value: 28, color: 'var(--amber)' },
  ];

  return (
    <div className="rounded-[1.5rem] border border-[var(--line-soft)] bg-[var(--bg-card)] p-5">
      <div className="space-y-2">
        {bars.map((bar) => (
          <div key={bar.label}>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-secondary)]">
                {bar.label}
              </span>
              <span className="text-[10px] font-semibold" style={{ color: bar.color }}>
                {bar.value}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
              <div
                className="h-full rounded-full"
                style={{ width: `${bar.value}%`, background: bar.color }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-xl border border-[var(--line-soft)] bg-[var(--bg-secondary)] px-3 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-muted)]">
          Next test
        </p>
        <p className="mt-1 text-[11px] text-[var(--fg-secondary)]">
          Confirmatory testing + targeted follow-up imaging
        </p>
      </div>
    </div>
  );
}

function DashboardPreview() {
  const stats = [
    { value: '47', label: 'Questions', color: 'var(--accent)' },
    { value: '12', label: 'Topics', color: 'var(--accent2)' },
    { value: '89', label: 'Citations', color: 'var(--amber)' },
  ];
  return (
    <div className="rounded-[1.5rem] border border-[var(--line-soft)] bg-[var(--bg-card)] p-5">
      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col items-center rounded-xl border border-[var(--line-soft)] bg-[var(--bg-secondary)] py-4"
          >
            <span
              className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight"
              style={{ color: s.color }}
            >
              {s.value}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--fg-muted)]">
              {s.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const PREVIEW_COMPONENTS: Record<
  'chat' | 'compare' | 'diagnosis' | 'pathways' | 'dashboard',
  React.FC
> = {
  chat: ChatPreview,
  compare: ComparePreview,
  diagnosis: DiagnosisPreview,
  pathways: PathwaysPreview,
  dashboard: DashboardPreview,
};

export function FeaturesGrid() {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.feature-intro > *',
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        },
      );

      gsap.fromTo(
        '.feature-exhibit',
        { opacity: 0, y: 36, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.85,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.feature-grid', start: 'top 82%', once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="px-6 py-20 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="feature-intro max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--accent-strong)]">
            Product Surfaces
          </p>
          <h2 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-[-0.05em] text-[var(--fg)] md:text-6xl">
            Five ways to explore medical guidance.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-8 text-[var(--fg-secondary)]">
            Ask cited clinical questions, compare major guidelines, trace treatment pathways, and
            review your own local insights in one system.
          </p>
        </div>

        <div className="feature-grid mt-12 grid gap-6 lg:grid-cols-2">
          {FEATURES.map((feature, index) => (
            <button
              key={feature.title}
              type="button"
              onClick={() => router.push(feature.href)}
              className="feature-exhibit group relative overflow-hidden rounded-[2rem] border border-[var(--line-strong)] p-7 text-left shadow-[var(--shadow-md)] transition duration-500 hover:-translate-y-1"
              style={{ background: 'var(--panel-strong)' }}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(89,165,177,0.12),transparent_40%)] opacity-0 transition duration-500 group-hover:opacity-100" />
              <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/60 to-transparent opacity-50" />

              <div className="relative flex min-h-[20rem] flex-col justify-between gap-8">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-[var(--line-soft)] bg-[var(--glass)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--fg-muted)]">
                      {feature.label}
                    </span>
                    <span className="text-sm text-[var(--fg-muted)]">0{index + 1}</span>
                  </div>

                  <h3 className="mt-8 max-w-md font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.04em] text-[var(--fg)]">
                    {feature.title}
                  </h3>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--fg-secondary)] md:text-base">
                    {feature.description}
                  </p>
                </div>

                {(() => {
                  const Preview = PREVIEW_COMPONENTS[feature.previewType];
                  return <Preview />;
                })()}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
