'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from '@/lib/gsap-init';

const TRUST_BADGES = ['NCCN', 'ESMO', 'JGCA', 'WHO', 'AJCC'];

const METRICS = [
  { value: '5', label: 'clinical bodies mapped' },
  { value: '4', label: 'interactive product surfaces' },
  { value: '1', label: 'evidence layer across every answer' },
];

export function HeroSection() {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-copy > *',
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.12 },
      );

      gsap.fromTo(
        '.hero-lab-shell',
        { opacity: 0, scale: 0.94, rotateX: 10, y: 30 },
        { opacity: 1, scale: 1, rotateX: 0, y: 0, duration: 1.1, ease: 'power3.out', delay: 0.25 },
      );

      gsap.fromTo(
        '.hero-float-card',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power2.out', delay: 0.65 },
      );

      gsap.to('.orbital-ring-a', {
        rotate: 360,
        duration: 26,
        ease: 'none',
        repeat: -1,
        transformOrigin: '50% 50%',
      });

      gsap.to('.orbital-ring-b', {
        rotate: -360,
        duration: 34,
        ease: 'none',
        repeat: -1,
        transformOrigin: '50% 50%',
      });

      gsap.to('.signal-dot', {
        scale: 1.22,
        opacity: 1,
        duration: 1.5,
        stagger: 0.12,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden px-6 pb-16 pt-10 md:pb-24 md:pt-16"
    >
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 h-full w-full object-cover opacity-30"
        style={{ filter: 'blur(2px) saturate(0.7)' }}
      >
        <source src="/videos/dna-animation.mp4" type="video/mp4" />
        <source src="/dna-hero.mp4" type="video/mp4" />
      </video>

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[var(--bg)]/72" />
        <div className="hero-ambient-glow hero-ambient-glow-a" />
        <div className="hero-ambient-glow hero-ambient-glow-b" />
        <div className="hero-mesh" />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100vh-8rem)] max-w-7xl items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="hero-copy max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--glass)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--accent)] shadow-[0_18px_45px_rgba(0,0,0,0.2)] backdrop-blur-xl">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_18px_var(--accent-glow)]" />
            Gastric Cancer Intelligence
          </div>

          <h1 className="mt-8 max-w-3xl font-[family-name:var(--font-display)] text-5xl font-semibold leading-[0.92] tracking-[-0.05em] text-[var(--fg)] md:text-7xl">
            Guideline complexity,
            <span className="block text-[var(--fg-soft)]">reduced to clinical clarity.</span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-[var(--fg-secondary)] md:text-lg">
            GastroGuide AI turns dense gastric cancer guidance into a calm, explorable system:
            cited answers, source comparisons, treatment pathways, and local insight without the
            chaos of a generic dashboard.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => router.push('/chat')}
              className="rounded-full bg-[var(--fg)] px-6 py-3 text-sm font-semibold text-[var(--bg-strong)] shadow-[0_20px_50px_rgba(15,23,42,0.18)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_28px_55px_rgba(15,23,42,0.22)]"
            >
              Enter Clinical Chat
            </button>
            <button
              type="button"
              onClick={() => router.push('/compare')}
              className="rounded-full border border-[var(--line-strong)] bg-[var(--glass)] px-6 py-3 text-sm font-medium text-[var(--fg-secondary)] backdrop-blur-xl transition duration-300 hover:border-[var(--accent)]/45 hover:text-[var(--fg)]"
            >
              Compare Guidelines
            </button>
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            {TRUST_BADGES.map((badge) => (
              <div
                key={badge}
                className="rounded-full border border-[var(--line-soft)] bg-[var(--glass)] px-4 py-2 text-xs font-medium tracking-[0.18em] text-[var(--fg-muted)] backdrop-blur-md"
              >
                {badge}
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-[1.6rem] border border-[var(--line-soft)] p-5 shadow-[var(--shadow-md)] backdrop-blur-xl"
                style={{ background: 'var(--panel-strong)' }}
              >
                <div className="text-3xl font-semibold tracking-[-0.04em] text-[var(--fg)]">
                  {metric.value}
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--fg-muted)]">{metric.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="hero-lab-shell relative mx-auto w-full max-w-[40rem] perspective-[1800px]">
          <div className="relative overflow-hidden rounded-[2.25rem] border border-[var(--line-strong)] p-5 shadow-[var(--shadow-lg)] backdrop-blur-2xl" style={{ background: 'var(--panel-strong)' }}>
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/55 to-transparent" />
            <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="rounded-[1.75rem] border border-[var(--line-strong)] p-5" style={{ background: 'var(--panel-contrast)' }}>
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--fg-muted)]">
                  <span>Clinical Intelligence Core</span>
                  <span>Live</span>
                </div>

                <div className="relative mt-5 aspect-square overflow-hidden rounded-[1.75rem] border border-[var(--line-soft)]" style={{ background: 'color-mix(in srgb, var(--panel-contrast) 86%, var(--bg) 14%)' }}>
                  <div className="orbital-ring-a absolute inset-[11%] rounded-full border border-[var(--line-strong)]" />
                  <div className="orbital-ring-b absolute inset-[20%] rounded-full border border-[rgba(143,160,174,0.4)]" />
                  <div className="absolute inset-[28%] rounded-full border border-[var(--line-strong)] shadow-[inset_0_0_30px_rgba(0,212,255,0.08)]" style={{ background: 'color-mix(in srgb, var(--panel-strong) 70%, transparent)' }} />

                  <div className="absolute inset-x-[28%] top-[18%] h-[64%]">
                    <div className="dna-rail dna-rail-left" />
                    <div className="dna-rail dna-rail-right" />
                    <div className="dna-rungs" />
                  </div>

                  <div className="absolute left-[16%] top-[22%] rounded-full border border-[var(--line-strong)] px-3 py-2 text-[11px] font-medium text-[var(--fg-secondary)] shadow-[var(--shadow-sm)]" style={{ background: 'var(--panel-strong)' }}>
                    staging logic
                  </div>
                  <div className="absolute right-[14%] top-[36%] rounded-full border border-[var(--line-strong)] px-3 py-2 text-[11px] font-medium text-[var(--fg-secondary)] shadow-[var(--shadow-sm)]" style={{ background: 'var(--panel-strong)' }}>
                    source agreement
                  </div>
                  <div className="absolute bottom-[18%] left-[24%] rounded-full border border-[var(--line-strong)] px-3 py-2 text-[11px] font-medium text-[var(--fg-secondary)] shadow-[var(--shadow-sm)]" style={{ background: 'var(--panel-strong)' }}>
                    evidence trace
                  </div>

                  <div className="signal-dot absolute left-[22%] top-[30%] h-3 w-3 rounded-full bg-[var(--accent)] opacity-70 shadow-[0_0_24px_rgba(89,165,177,0.4)]" />
                  <div className="signal-dot absolute right-[26%] top-[26%] h-2.5 w-2.5 rounded-full bg-[var(--coral)] opacity-70 shadow-[0_0_18px_rgba(222,127,104,0.35)]" />
                  <div className="signal-dot absolute bottom-[24%] left-[32%] h-2.5 w-2.5 rounded-full bg-[var(--steel)] opacity-70 shadow-[0_0_18px_rgba(111,141,154,0.28)]" />
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="hero-float-card rounded-[1.6rem] border border-[var(--line-strong)] p-4 shadow-[var(--shadow-md)] backdrop-blur-xl" style={{ background: 'var(--panel-strong)' }}>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--fg-muted)]">
                    Response Stack
                  </div>
                  <div className="mt-4 grid gap-3">
                    <div
                      className="rounded-[1.2rem] border border-[var(--line-soft)] p-3"
                      style={{ background: 'color-mix(in srgb, var(--bg-card) 94%, var(--accent) 6%)' }}
                    >
                      <div className="text-xs font-medium text-[var(--fg-secondary)]">Retrieval</div>
                      <div className="mt-2 h-1.5 rounded-full bg-[var(--line-soft)]">
                        <div className="h-full w-[78%] rounded-full bg-[var(--accent)]" />
                      </div>
                    </div>
                    <div
                      className="rounded-[1.2rem] border border-[var(--line-soft)] p-3"
                      style={{ background: 'color-mix(in srgb, var(--bg-card) 94%, var(--accent2) 6%)' }}
                    >
                      <div className="text-xs font-medium text-[var(--fg-secondary)]">Reranking</div>
                      <div className="mt-2 h-1.5 rounded-full bg-[var(--line-soft)]">
                        <div className="h-full w-[63%] rounded-full bg-[var(--accent2)]" />
                      </div>
                    </div>
                    <div
                      className="rounded-[1.2rem] border border-[var(--line-soft)] p-3"
                      style={{ background: 'color-mix(in srgb, var(--bg-card) 94%, var(--amber) 6%)' }}
                    >
                      <div className="text-xs font-medium text-[var(--fg-secondary)]">Citation assembly</div>
                      <div className="mt-2 h-1.5 rounded-full bg-[var(--line-soft)]">
                        <div className="h-full w-[86%] rounded-full bg-[var(--amber)]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hero-float-card rounded-[1.6rem] border border-[var(--line-strong)] p-4 shadow-[var(--shadow-md)] backdrop-blur-xl" style={{ background: 'var(--panel-strong)' }}>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--fg-muted)]">
                    Citation Preview
                  </div>
                  <div className="mt-4 space-y-3">
                    <div className="rounded-[1.1rem] border border-[var(--line-soft)] bg-[var(--bg-card)] px-3 py-3">
                      <div className="text-xs font-semibold text-[var(--fg)]">[1] NCCN Gastric Cancer</div>
                      <p className="mt-1 text-xs leading-5 text-[var(--fg-muted)]">
                        Stage-specific treatment guidance linked to the visible answer path.
                      </p>
                    </div>
                    <div className="rounded-[1.1rem] border border-[var(--line-soft)] bg-[var(--bg-card)] px-3 py-3">
                      <div className="text-xs font-semibold text-[var(--fg)]">[2] ESMO Consensus</div>
                      <p className="mt-1 text-xs leading-5 text-[var(--fg-muted)]">
                        Comparative recommendation surfaced next to the agreement signal.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="hero-float-card rounded-[1.6rem] border border-[var(--line-strong)] p-4 shadow-[var(--shadow-md)]" style={{ background: 'var(--panel-contrast)' }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--fg-muted)]">
                        Purpose Built
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[var(--fg-secondary)]">
                        Not another chatbot shell. A guided interface for clinical reasoning.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => router.push('/pathways')}
                      className="rounded-full border border-[var(--line-strong)] bg-[var(--glass)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg)] transition hover:border-[var(--accent)]/45"
                    >
                      Pathways
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
