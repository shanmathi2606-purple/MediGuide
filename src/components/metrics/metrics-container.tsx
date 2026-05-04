'use client';

import { useState, useRef, useCallback } from 'react';
import Papa from 'papaparse';
import type { BenchmarkSummary, BenchmarkResult } from '@/types';
import { runBenchmark, clearBenchmarkResults, type BenchmarkProgress } from '@/lib/benchmark';
import { SAMPLE_QUESTIONS } from '@/data/sample-questions';
import { HeroCounters } from './hero-counters';
import { AccuracyChart } from './accuracy-chart';
import { ResponseTimeChart } from './response-time-chart';
import { CitationChart } from './citation-chart';
import { DetailsTable } from './details-table';
import { NlpMetricsChart } from './nlp-metrics-chart';

interface MetricsContainerProps {
  summary: BenchmarkSummary | null;
  onSummaryChange: (s: BenchmarkSummary) => void;
}

type Tab = 'overview' | 'details' | 'export';

function pct(v: number) { return `${(v * 100).toFixed(0)}%`; }
function metricColor(rag: number, nonRag: number) {
  if (rag > nonRag) return { rag: '#10b981', nonRag: '#ef4444' };
  if (nonRag > rag) return { rag: '#ef4444', nonRag: '#10b981' };
  return { rag: 'var(--fg-muted)', nonRag: 'var(--fg-muted)' };
}

export function MetricsContainer({ summary, onSummaryChange }: MetricsContainerProps) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<BenchmarkProgress | null>(null);
  const [liveResults, setLiveResults] = useState<BenchmarkResult[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadedQuestions, setUploadedQuestions] = useState<any[] | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  async function handleRunBenchmark() {
    setIsRunning(true);
    setProgress(null);
    setLiveResults([]);
    abortRef.current = new AbortController();

    try {
      const questions = uploadedQuestions || SAMPLE_QUESTIONS;
      const result = await runBenchmark(
        questions,
        '',
        (p) => setProgress(p),
        abortRef.current.signal,
        (r) => setLiveResults((prev) => [...prev, r]),
      );
      onSummaryChange(result);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Benchmark failed:', err);
      }
    } finally {
      setIsRunning(false);
      setProgress(null);
      abortRef.current = null;
    }
  }

  function handleStopBenchmark() {
    abortRef.current?.abort();
  }

  function handleClearResults() {
    clearBenchmarkResults();
    onSummaryChange(null as unknown as BenchmarkSummary);
    window.location.reload();
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'details', label: 'Details' },
    { key: 'export', label: 'Export' },
  ];

  // File parse helper — shared by input change and drop
  const parseFile = useCallback((file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        if (ext === 'json') {
          const data = JSON.parse(event.target?.result as string);
          if (Array.isArray(data)) setUploadedQuestions(data);
          else alert('JSON must be an array of questions');
        } else if (ext === 'csv') {
          Papa.parse(event.target?.result as string, {
            header: true,
            skipEmptyLines: true,
            complete: (results: Papa.ParseResult<any>) => {
              setUploadedQuestions(results.data as any[]);
            },
            error: () => alert('CSV parse error'),
          });
        } else {
          alert('Unsupported file type. Please upload a .csv or .json file.');
        }
      } catch {
        alert('File parse error.');
      }
    };
    if (ext === 'json' || ext === 'csv') reader.readAsText(file);
    else alert('Unsupported file type.');
  }, []);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
    // reset so the same file can be re-selected
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) parseFile(file);
  }

  const questionCount = (uploadedQuestions ?? SAMPLE_QUESTIONS).length;

  // Hidden file input — always rendered, triggered by fileInputRef.current.click()
  const hiddenFileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept=".csv,.json"
      className="hidden"
      onChange={handleFileUpload}
    />
  );

  // No summary and no live results yet — show the upload + run UI
  if (!summary && liveResults.length === 0 && !isRunning) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        {hiddenFileInput}
        <div
          className="mb-6 w-full max-w-md rounded-2xl border-2 border-dashed transition-colors cursor-pointer"
          style={{
            borderColor: isDragging ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 30%, transparent)',
            background: isDragging ? 'var(--accent-soft)' : 'transparent',
          }}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center gap-2 py-8 px-4 select-none">
            <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth={1.5}>
              <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 12V4m0 0l-3 3m3-3l3 3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {uploadedQuestions ? (
              <p className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                ✓ {uploadedQuestions.length} questions loaded
              </p>
            ) : (
              <p className="text-sm text-[var(--fg-muted)]">
                <span style={{ color: 'var(--accent)' }}>Click to upload</span> or drag &amp; drop
              </p>
            )}
            <p className="text-[11px] text-[var(--fg-muted)]">.json or .csv</p>
          </div>
        </div>
        <div
          className="w-24 h-24 rounded-full flex items-center justify-center mb-6"
          style={{ background: 'var(--accent-soft)', border: '1px solid rgba(0,212,255,0.15)' }}
        >
          <svg className="w-12 h-12" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth={1.5}>
            <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h2 className="text-xl font-[family-name:var(--font-display)] font-semibold text-[var(--fg)] mb-2">
          No Benchmark Data Yet
        </h2>
        <p className="text-sm text-[var(--fg-muted)] text-center max-w-md mb-6">
          Upload a JSON file and run a benchmark to compare RAG vs Non-RAG across BLEU, Precision, and Recall.
        </p>
        <button
          onClick={handleRunBenchmark}
          className="rounded-xl px-6 py-3 text-sm font-semibold text-[var(--on-accent)] transition hover:scale-105 active:scale-95"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}
        >
          Run Benchmark ({questionCount} questions)
        </button>
      </div>
    );
  }

  // Running — show progress bar + live comparison table
  if (!summary) {
    return (
      <div className="space-y-6">
        {hiddenFileInput}
        {/* Progress bar */}
        <div className="rounded-xl border border-[var(--accent)]/20 px-5 py-4" style={{ background: 'rgba(0,212,255,0.04)' }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
              <span className="text-sm font-medium text-[var(--accent)]">
                {isRunning
                  ? `Running question ${progress?.current ?? 0} / ${progress?.total ?? questionCount}`
                  : `${liveResults.length} questions completed`}
              </span>
            </div>
            {isRunning && (
              <button onClick={handleStopBenchmark} className="text-xs text-red-400 hover:text-red-300 transition">
                Stop
              </button>
            )}
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${((progress?.current ?? liveResults.length) / (progress?.total ?? questionCount)) * 100}%`,
                background: 'linear-gradient(90deg, var(--accent), var(--accent2))',
              }}
            />
          </div>
          {progress?.currentQuestion && (
            <p className="mt-2 text-[10px] text-[var(--fg-muted)] truncate">{progress.currentQuestion}</p>
          )}
        </div>

        {/* Live comparison table */}
        {liveResults.length > 0 && (
          <div className="rounded-2xl border border-[var(--border)] overflow-hidden" style={{ background: 'var(--bg-card)' }}>
            <div className="px-5 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--fg)]">Live Results — RAG vs Non-RAG</span>
              <span className="text-[10px] text-[var(--fg-muted)]">{liveResults.length} completed</span>
            </div>
            <div className="overflow-x-auto max-h-[520px] overflow-y-auto no-scrollbar">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10" style={{ background: 'var(--bg-secondary)' }}>
                  <tr>
                    <th className="px-3 py-2.5 text-left font-medium text-[var(--fg-muted)] whitespace-nowrap">#</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[var(--fg-muted)]">Question</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[var(--fg-muted)] whitespace-nowrap">Topic</th>
                    <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent)' }}>RAG BLEU</th>
                    <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent2)' }}>Non-RAG BLEU</th>
                    <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent)' }}>RAG Prec.</th>
                    <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent2)' }}>NR Prec.</th>
                    <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent)' }}>RAG Recall</th>
                    <th className="px-3 py-2.5 text-center font-medium whitespace-nowrap" style={{ color: 'var(--accent2)' }}>NR Recall</th>
                    <th className="px-3 py-2.5 text-right font-medium text-[var(--fg-muted)] whitespace-nowrap">RAG Time</th>
                    <th className="px-3 py-2.5 text-right font-medium text-[var(--fg-muted)] whitespace-nowrap">NR Time</th>
                  </tr>
                </thead>
                <tbody>
                  {liveResults.map((r) => {
                    const bleuC = metricColor(r.ragBleu, r.nonRagBleu);
                    const precC = metricColor(r.ragPrecision, r.nonRagPrecision);
                    const recC = metricColor(r.ragRecall, r.nonRagRecall);
                    return (
                      <tr key={r.questionId} className="border-t border-[var(--border)] hover:bg-[var(--bg-card-hover)] transition-colors">
                        <td className="px-3 py-2 text-[var(--fg-muted)]">{r.questionId}</td>
                        <td className="px-3 py-2 text-[var(--fg)] max-w-[280px] text-wrap-anywhere">{r.question}</td>
                        <td className="px-3 py-2 text-[var(--fg-muted)] whitespace-nowrap capitalize">{r.topic}</td>
                        <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: bleuC.rag }}>{pct(r.ragBleu)}</td>
                        <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: bleuC.nonRag }}>{pct(r.nonRagBleu)}</td>
                        <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: precC.rag }}>{pct(r.ragPrecision)}</td>
                        <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: precC.nonRag }}>{pct(r.nonRagPrecision)}</td>
                        <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: recC.rag }}>{pct(r.ragRecall)}</td>
                        <td className="px-3 py-2 text-center font-semibold whitespace-nowrap" style={{ color: recC.nonRag }}>{pct(r.nonRagRecall)}</td>
                        <td className="px-3 py-2 text-right text-[var(--fg-muted)] whitespace-nowrap">{(r.ragTime / 1000).toFixed(1)}s</td>
                        <td className="px-3 py-2 text-right text-[var(--fg-muted)] whitespace-nowrap">{(r.nonRagTime / 1000).toFixed(1)}s</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // summary is guaranteed non-null here
  return (
    <div className="space-y-6">
      {hiddenFileInput}
      {/* Hero counters */}
      <HeroCounters
        ragAccuracy={summary!.ragAccuracy}
        nonRagAccuracy={summary!.nonRagAccuracy}
        avgRagTime={summary!.avgRagTime}
        avgNonRagTime={summary!.avgNonRagTime}
        citationCoverage={summary!.citationCoverage}
        avgRagBleu={summary!.avgRagBleu ?? 0}
        avgNonRagBleu={summary!.avgNonRagBleu ?? 0}
        avgRagPrecision={summary!.avgRagPrecision ?? 0}
        avgNonRagPrecision={summary!.avgNonRagPrecision ?? 0}
        avgRagRecall={summary!.avgRagRecall ?? 0}
        avgNonRagRecall={summary!.avgNonRagRecall ?? 0}
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border)]">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
              activeTab === tab.key
                ? 'text-[var(--accent)]'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            {tab.label}
            {activeTab === tab.key && (
              <div
                className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[var(--accent)]"
                style={{ boxShadow: '0 1px 8px var(--accent-glow)' }}
              />
            )}
          </button>
        ))}

        {/* Meta info */}
        <div className="ml-auto flex flex-wrap items-center gap-3 text-[10px] text-[var(--fg-muted)] py-2">
          <span>Model: {summary!.model || 'Default'}</span>
          <span>Completed: {new Date(summary!.completedAt).toLocaleDateString()}</span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
          >
            {uploadedQuestions ? `↑ ${uploadedQuestions.length} qs` : 'Upload'}
          </button>
          <button
            onClick={handleClearResults}
            className="text-red-400 hover:text-red-300 transition"
          >
            Clear
          </button>
          <button
            onClick={handleRunBenchmark}
            disabled={isRunning}
            className="text-[var(--accent)] hover:text-[var(--accent-text)] transition disabled:opacity-40"
          >
            {isRunning ? 'Running...' : 'Re-run'}
          </button>
        </div>
      </div>

      {/* Running progress overlay */}
      {isRunning && progress && (
        <div className="rounded-xl border border-[var(--accent)]/20 px-4 py-3 flex flex-wrap items-center gap-3" style={{ background: 'rgba(0,212,255,0.04)' }}>
          <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
          <span className="text-xs text-[var(--accent)]">
            Running question {progress.current} / {progress.total}
          </span>
          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${(progress.current / progress.total) * 100}%`,
                background: 'linear-gradient(90deg, var(--accent), var(--accent2))',
              }}
            />
          </div>
          <button onClick={handleStopBenchmark} className="text-xs text-red-400 hover:text-red-300">Stop</button>
        </div>
      )}

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Row 1: BLEU, Precision, Recall bar charts */}
          <div className="grid gap-6 lg:grid-cols-3">
            <NlpMetricsChart results={summary!.results} />
          </div>
          {/* Row 2: Response time */}
          <div className="min-w-0">
            <ResponseTimeChart results={summary!.results} />
          </div>
          {/* Row 3: Accuracy + Citation side by side (smaller) */}
          <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
            <div className="min-w-0">
              <AccuracyChart results={summary!.results} compact />
            </div>
            <div className="min-w-0">
              <CitationChart coverage={summary!.citationCoverage} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'details' && (
        <DetailsTable results={summary!.results} />
      )}

      {activeTab === 'export' && (
        <div className="rounded-2xl border border-[var(--border)] p-8 text-center" style={{ background: 'var(--bg-card)' }}>
          <svg className="w-12 h-12 mx-auto mb-4 text-[var(--fg-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">Export Benchmark Report</h3>
          <p className="text-sm text-[var(--fg-muted)] mb-6 max-w-md mx-auto">
            Download the full benchmark data including all {summary!.results.length} question results, accuracy scores, and timing metrics.
          </p>
          <button
            onClick={() => {
              const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `benchmark-${new Date(summary!.completedAt).toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="rounded-xl px-6 py-3 text-sm font-semibold text-[var(--on-accent)] transition hover:scale-105 active:scale-95"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}
          >
            Download JSON Report
          </button>
        </div>
      )}
    </div>
  );
}
