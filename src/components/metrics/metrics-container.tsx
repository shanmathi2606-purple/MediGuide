'use client';

import { useState, useRef } from 'react';
import Papa from 'papaparse';
import type { BenchmarkSummary } from '@/types';
import { runBenchmark, clearBenchmarkResults, type BenchmarkProgress } from '@/lib/benchmark';
import { SAMPLE_QUESTIONS } from '@/data/sample-questions';
import { HeroCounters } from './hero-counters';
import { AccuracyChart } from './accuracy-chart';
import { ResponseTimeChart } from './response-time-chart';
import { CitationChart } from './citation-chart';
import { DetailsTable } from './details-table';

interface MetricsContainerProps {
  summary: BenchmarkSummary | null;
  onSummaryChange: (s: BenchmarkSummary) => void;
}

type Tab = 'overview' | 'details' | 'export';

export function MetricsContainer({ summary, onSummaryChange }: MetricsContainerProps) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<BenchmarkProgress | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Store uploaded questions if any
  const [uploadedQuestions, setUploadedQuestions] = useState<any[] | null>(null);

  async function handleRunBenchmark() {
    setIsRunning(true);
    setProgress(null);
    abortRef.current = new AbortController();

    try {
      const questions = uploadedQuestions || SAMPLE_QUESTIONS;
      const result = await runBenchmark(
        questions,
        '', // use default model
        (p) => setProgress(p),
        abortRef.current.signal,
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

  // File upload handler
  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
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
  }

  // No data yet — show run benchmark UI
  if (!summary) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <div className="mb-6">
          <input
            type="file"
            accept=".csv,.json"
            onChange={handleFileUpload}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--accent-soft)] file:text-[var(--accent)] hover:file:bg-[var(--accent)] hover:file:text-white"
          />
          {uploadedQuestions && (
            <div className="mt-2 text-xs text-[var(--fg-muted)]">{uploadedQuestions.length} questions loaded from file.</div>
          )}
        </div>
        <div
          className="w-24 h-24 rounded-full flex items-center justify-center"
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
          Run a benchmark to compare RAG vs Non-RAG performance across {SAMPLE_QUESTIONS.length} sample gastric cancer questions.
          This will take several minutes.
        </p>
        {isRunning ? (
          <div className="w-full max-w-md">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[var(--accent)]">
                Running question {progress?.current || 0} / {progress?.total || SAMPLE_QUESTIONS.length}
              </span>
              <button
                onClick={handleStopBenchmark}
                className="text-xs text-red-400 hover:text-red-300 transition"
              >
                Stop
              </button>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${((progress?.current || 0) / (progress?.total || 1)) * 100}%`,
                  background: 'linear-gradient(90deg, var(--accent), var(--accent2))',
                }}
              />
            </div>
            {progress?.currentQuestion && (
              <p className="mt-2 text-[10px] text-[var(--fg-muted)] truncate">
                {progress.currentQuestion}
              </p>
            )}
          </div>
        ) : (
          <button
            onClick={handleRunBenchmark}
            className="rounded-xl px-6 py-3 text-sm font-semibold text-[var(--on-accent)] transition hover:scale-105 active:scale-95"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}
          >
            Run Benchmark ({SAMPLE_QUESTIONS.length} questions)
          </button>
        )}
      </div>
    );
  }

  // summary is guaranteed non-null here
  return (
    <div className="space-y-6">
      {/* Hero counters */}
      <HeroCounters
        ragAccuracy={summary!.ragAccuracy}
        nonRagAccuracy={summary!.nonRagAccuracy}
        avgRagTime={summary!.avgRagTime}
        avgNonRagTime={summary!.avgNonRagTime}
        citationCoverage={summary!.citationCoverage}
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
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="min-w-0">
              <AccuracyChart results={summary!.results} />
            </div>
            <div className="min-w-0">
              <CitationChart coverage={summary!.citationCoverage} />
            </div>
          </div>
          <div className="min-w-0">
            <ResponseTimeChart results={summary!.results} />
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
