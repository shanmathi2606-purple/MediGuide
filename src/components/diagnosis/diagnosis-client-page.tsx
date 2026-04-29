'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ContentMode, DiagnosisAssessment, DiagnosisRequest, UserRole } from '@/types';
import { getPreferences, savePreferences } from '@/stores/preferences';
import { ModelSelector } from '@/components/chat/model-selector';
import { getSpecialtyConfig } from '@/lib/specialties';

const ROLE_OPTIONS: UserRole[] = ['doctor', 'researcher', 'student', 'patient'];
const MODE_OPTIONS: ContentMode[] = ['clinical', 'simplified'];

function defaultPayload(): Omit<DiagnosisRequest, 'role' | 'mode' | 'model'> {
  return {
    chiefComplaint: '',
    symptoms: '',
    duration: '',
    age: undefined,
    sex: '',
    comorbidities: '',
    labs: '',
    imaging: '',
    additionalNotes: '',
  };
}

function triageStyles(triage: DiagnosisAssessment['triage']): {
  label: string;
  style: React.CSSProperties;
} {
  if (triage === 'emergency') {
    return {
      label: 'Emergency',
      style: {
        background: 'rgba(239, 68, 68, 0.14)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        color: '#ef4444',
      },
    };
  }
  if (triage === 'urgent') {
    return {
      label: 'Urgent',
      style: {
        background: 'var(--amber-soft)',
        border: '1px solid color-mix(in srgb, var(--amber) 50%, transparent)',
        color: 'var(--amber)',
      },
    };
  }
  return {
    label: 'Routine',
    style: {
      background: 'rgba(16, 185, 129, 0.14)',
      border: '1px solid rgba(16, 185, 129, 0.35)',
      color: '#10b981',
    },
  };
}

export function DiagnosisClientPage() {
  const [role, setRole] = useState<UserRole>('patient');
  const [mode, setMode] = useState<ContentMode>('simplified');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [form, setForm] = useState(defaultPayload);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisAssessment | null>(null);

  useEffect(() => {
    const prefs = getPreferences();
    setRole(prefs.role);
    setMode(prefs.mode);
    setSelectedModel(prefs.selectedModel || '');
  }, []);

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function runAssessment() {
    setError(null);
    setResult(null);

    if (!form.chiefComplaint.trim() || !form.symptoms.trim() || !form.duration.trim()) {
      setError('Chief complaint, symptoms, and duration are required.');
      return;
    }

    setBusy(true);
    try {
      const payload: DiagnosisRequest = {
        ...form,
        specialty: 'general',
        role,
        mode,
        model: selectedModel || undefined,
      };

      const response = await fetch('/api/diagnosis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(typeof data?.error === 'string' ? data.error : 'Diagnosis assessment failed.');
      }

      setResult(data as DiagnosisAssessment);
      savePreferences({ role, mode, selectedModel: selectedModel || undefined });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Diagnosis assessment failed.');
    } finally {
      setBusy(false);
    }
  }

  const triage = result ? triageStyles(result.triage) : null;
  const topDiagnosis = result?.differentials[0]?.diagnosis;
  const specialtyConfig = getSpecialtyConfig('general');
  const pathwayHref = result?.likelyStage
    ? `/pathways?stage=${encodeURIComponent(result.likelyStage)}${
        topDiagnosis ? `&topic=${encodeURIComponent(topDiagnosis)}` : ''
      }`
    : topDiagnosis
      ? `/pathways?topic=${encodeURIComponent(topDiagnosis)}`
      : '/pathways';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--accent)]">Diagnosis</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--fg)]">
          Diagnostic assessment workspace
        </h1>
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          Generate a guideline-grounded differential diagnosis for <strong>{specialtyConfig.label}</strong> with calibrated confidence, safety triage, and confirmatory next steps.
        </p>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_1.2fr]">
        <section className="glow-card self-start rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as UserRole)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              >
                {ROLE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option[0].toUpperCase() + option.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Mode
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value as ContentMode)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              >
                {MODE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option[0].toUpperCase() + option.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Model
              <div className="mt-1">
                <ModelSelector selectedModel={selectedModel} onModelChange={setSelectedModel} />
              </div>
            </label>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Chief complaint *
              <input
                value={form.chiefComplaint}
                onChange={(event) => updateField('chiefComplaint', event.target.value)}
                placeholder="e.g., Persistent fever and fatigue"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Symptoms *
              <textarea
                value={form.symptoms}
                onChange={(event) => updateField('symptoms', event.target.value)}
                placeholder="List symptom pattern, severity, associated signs, and relevant negatives."
                rows={4}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                Duration *
                <input
                  value={form.duration}
                  onChange={(event) => updateField('duration', event.target.value)}
                  placeholder="e.g., 6 weeks"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
                />
              </label>

              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                Age
                <input
                  type="number"
                  value={form.age ?? ''}
                  onChange={(event) =>
                    updateField('age', event.target.value ? Number(event.target.value) : undefined)
                  }
                  placeholder="e.g., 62"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
                />
              </label>

              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                Sex
                <input
                  value={form.sex}
                  onChange={(event) => updateField('sex', event.target.value)}
                  placeholder="e.g., Male"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Comorbidities
              <textarea
                value={form.comorbidities}
                onChange={(event) => updateField('comorbidities', event.target.value)}
                rows={2}
                placeholder="e.g., Hypertension, diabetes, asthma"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Labs
              <textarea
                value={form.labs}
                onChange={(event) => updateField('labs', event.target.value)}
                rows={2}
                placeholder="e.g., Hb 10.2, ferritin low, positive occult blood"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Imaging / endoscopy
              <textarea
                value={form.imaging}
                onChange={(event) => updateField('imaging', event.target.value)}
                rows={2}
                placeholder="e.g., Chest X-ray, ultrasound, or blood test findings"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Additional notes
              <textarea
                value={form.additionalNotes}
                onChange={(event) => updateField('additionalNotes', event.target.value)}
                rows={2}
                placeholder="Any constraints, prior therapies, or clinical concerns"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"
              />
            </label>
          </div>

          {error ? (
            <p className="mt-4 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => void runAssessment()}
            disabled={busy}
            className="mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))', color: 'var(--on-accent)' }}
          >
            {busy ? 'Generating diagnosis assessment...' : 'Generate diagnosis assessment'}
          </button>
        </section>

        <section className="space-y-4">
          {!result ? (
            <div className="ui-state-card ui-state-card-loading p-6 text-sm">
              <p className="text-[var(--fg-secondary)]">
                Run an assessment to view differential diagnosis ranking, confidence, confirmatory tests, and treatment direction.
              </p>
            </div>
          ) : (
            <>
              <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  {triage ? (
                    <span className="rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider" style={triage.style}>
                      {triage.label} triage
                    </span>
                  ) : null}
                  {result.likelyStage ? (
                    <span className="rounded-full border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--fg-secondary)]">
                      {result.likelyStage.replace('stage-', 'Stage ').toUpperCase()}
                    </span>
                  ) : null}
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--fg)]">
                  Clinical summary
                </h2>
                <p className="mt-3 text-sm leading-7 text-[var(--fg-secondary)]">{result.clinicalSummary}</p>
                <p className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--fg-muted)]">
                  {result.uncertaintyNote}
                </p>
              </div>

              <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
                <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">
                  Differential diagnosis
                </h3>
                <div className="mt-4 space-y-4">
                  {result.differentials.map((item, index) => (
                    <div key={`${item.diagnosis}-${index}`} className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[var(--fg)]">{item.diagnosis}</p>
                        <span className="text-xs font-semibold text-[var(--accent)]">{item.confidence}%</span>
                      </div>
                      <div className="mb-3 h-2 overflow-hidden rounded-full bg-[var(--bg-card)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${item.confidence}%`, background: 'linear-gradient(90deg, var(--accent), var(--accent2))' }}
                        />
                      </div>
                      <p className="text-xs leading-6 text-[var(--fg-secondary)]">{item.rationale}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {item.supportingCitationIds.map((citationId) => (
                          <span key={citationId} className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                            [{citationId}]
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
                <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">
                  Confirmatory plan
                </h3>
                <div className="mt-4 space-y-3">
                  {result.recommendedTests.map((test, index) => (
                    <div key={`${test.test}-${index}`} className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--fg)]">{test.test}</p>
                        <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                          {test.urgency}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--fg-secondary)]">
                        <span className="font-semibold text-[var(--fg)]">Purpose:</span> {test.purpose}
                      </p>
                      <p className="mt-1 text-xs text-[var(--fg-secondary)]">
                        <span className="font-semibold text-[var(--fg)]">Expected finding:</span> {test.expectedFinding}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {test.supportingCitationIds.map((citationId) => (
                          <span key={citationId} className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                            [{citationId}]
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
                <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">
                  Treatment direction
                </h3>
                <p className="mt-3 text-sm leading-7 text-[var(--fg-secondary)]">{result.treatmentDirection}</p>
                <Link
                  href={pathwayHref}
                  className="mt-4 inline-flex rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent)] transition hover:border-[var(--accent)]"
                >
                  Open pathway view
                </Link>
              </div>

              <div className="glow-card rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-glow)]">
                <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--fg)]">
                  Evidence citations
                </h3>
                <div className="mt-4 space-y-2">
                  {result.citations.map((citation) => (
                    <div key={citation.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-3">
                      <p className="text-xs font-semibold text-[var(--fg)]">
                        [{citation.id}] {citation.source}
                        {citation.page ? ` (p.${citation.page})` : ''}
                      </p>
                      <p className="mt-1 text-xs text-[var(--fg-muted)]">{citation.excerpt}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
