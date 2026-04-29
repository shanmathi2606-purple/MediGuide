'use client';

import { useEffect, useState } from 'react';
import type { FreeModel } from '@/types';
import { useTheme } from '@/components/layout/theme-provider';

interface ModelSelectorProps {
  selectedModel: string;
  onModelChange: (model: string) => void;
}

const FALLBACK_MODELS: FreeModel[] = [
  { id: 'openai/gpt-oss-20b:free', name: 'OpenAI GPT-OSS 20B', contextLength: 131072 },
  { id: 'arcee-ai/trinity-mini:free', name: 'Arcee Trinity Mini', contextLength: 8192 },
  { id: 'meta-llama/llama-3.1-8b-instruct:free', name: 'Llama 3.1 8B', contextLength: 131072 },
  { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B', contextLength: 32768 },
  { id: 'google/gemma-2-9b-it:free', name: 'Gemma 2 9B', contextLength: 8192 },
  { id: 'qwen/qwen-2.5-7b-instruct:free', name: 'Qwen 2.5 7B', contextLength: 32768 },
];

export function ModelSelector({ selectedModel, onModelChange }: ModelSelectorProps) {
  const { theme } = useTheme();
  const [models, setModels] = useState<FreeModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFallback, setIsFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchModels() {
      try {
        const res = await fetch('/api/models');
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (cancelled) return;

        const fetched: FreeModel[] = data.models ?? [];
        if (fetched.length > 0) {
          setModels(fetched);
          setIsFallback(!!data.fallback);
        } else {
          setModels(FALLBACK_MODELS);
          setIsFallback(true);
        }
      } catch {
        if (cancelled) return;
        setModels(FALLBACK_MODELS);
        setIsFallback(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchModels();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2 py-1"
        style={{ background: 'var(--bg-secondary)' }}
      >
        <svg className="w-3 h-3 text-[var(--fg-muted)] animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-xs text-[var(--fg-muted)]">Loading...</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      {isFallback && (
        <span title="Using fallback model list" className="text-[var(--amber)] text-xs leading-none">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </span>
      )}
      <div
        className="relative inline-flex overflow-hidden ui-control"
      >
        <svg className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--fg-muted)] pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
        <select
          value={selectedModel}
          onChange={(e) => onModelChange(e.target.value)}
          className="appearance-none bg-transparent text-xs text-[var(--fg-secondary)] pl-7 pr-6 py-1.5 cursor-pointer focus:outline-none focus:text-[var(--fg)] max-w-[180px] truncate min-w-0"
          style={{
            colorScheme: theme,
            backgroundColor: 'var(--bg-card)',
            color: 'var(--fg)',
          }}
        >
          {models.map((model) => (
            <option
              key={model.id}
              value={model.id}
              style={{ backgroundColor: 'var(--bg-card)', color: 'var(--fg)' }}
            >
              {model.name}
            </option>
          ))}
        </select>
        <svg className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--fg-muted)] pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}
