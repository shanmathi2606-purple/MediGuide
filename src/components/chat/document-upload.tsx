'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { UploadProgressEvent } from '@/types';

interface DocumentUploadProps {
  isOpen: boolean;
  onClose: () => void;
}

interface UploadedFile {
  name: string;
  documentId: string;
  chunks: number;
}

interface UploadMetadataForm {
  source: string;
  organization: string;
  specialty: 'general' | 'gastric';
  publisher: string;
  guidelineType: string;
  publicationDate: string;
  evidenceLevel: string;
}

const STAGE_LABELS: Record<string, string> = {
  parsing: 'Parsing...',
  chunking: 'Chunking...',
  embedding: 'Embedding...',
  storing: 'Storing...',
  complete: 'Complete!',
};

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const UPLOAD_HISTORY_STORAGE_KEY = 'mediguide.uploadHistory.v1';

export function DocumentUpload({ isOpen, onClose }: DocumentUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgressEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [metadata, setMetadata] = useState<UploadMetadataForm>({
    source: '',
    organization: '',
    specialty: 'general',
    publisher: '',
    guidelineType: '',
    publicationDate: '',
    evidenceLevel: '',
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [contentHeight, setContentHeight] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateHeight = () => {
      if (!containerRef.current) return;
      setContentHeight(containerRef.current.scrollHeight);
    };

    updateHeight();

    const observer = new ResizeObserver(() => {
      updateHeight();
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [isOpen, showAdvanced, uploading, progress, error, uploadedFiles.length]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(UPLOAD_HISTORY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;

      const restored = parsed
        .filter((entry): entry is UploadedFile =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof (entry as UploadedFile).name === 'string' &&
          typeof (entry as UploadedFile).documentId === 'string' &&
          typeof (entry as UploadedFile).chunks === 'number',
        )
        .slice(0, 30);

      setUploadedFiles(restored);
    } catch {
      // Ignore malformed local history.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(UPLOAD_HISTORY_STORAGE_KEY, JSON.stringify(uploadedFiles.slice(0, 30)));
    } catch {
      // Ignore storage failures.
    }
  }, [uploadedFiles]);

  const resetState = () => {
    setProgress(null);
    setError(null);
  };

  const processUpload = useCallback(async (file: File) => {
    resetState();

    // Client-side validation
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are accepted.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('File exceeds 20MB limit.');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const source = metadata.source.trim();
      const organization = metadata.organization.trim();
      const publisher = metadata.publisher.trim();
      const guidelineType = metadata.guidelineType.trim();
      const publicationDate = metadata.publicationDate.trim();
      const evidenceLevel = metadata.evidenceLevel.trim();

      if (source) formData.append('source', source);
      if (organization) formData.append('organization', organization);
      if (publisher) formData.append('publisher', publisher);
      if (guidelineType) formData.append('guidelineType', guidelineType);
      if (publicationDate) formData.append('publicationDate', publicationDate);
      if (evidenceLevel) formData.append('evidenceLevel', evidenceLevel);
      formData.append('specialty', metadata.specialty);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Upload failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const dataMatch = line.match(/^data:\s*(.+)$/m);
          if (!dataMatch) continue;

          try {
            const event: UploadProgressEvent = JSON.parse(dataMatch[1]);
            setProgress(event);

            if (event.stage === 'error') {
              setError(event.error || 'Upload failed.');
              setUploading(false);
              return;
            }

            if (event.stage === 'complete') {
              setUploadedFiles((prev) => {
                const nextEntry: UploadedFile = {
                  name: file.name,
                  documentId: event.documentId || '',
                  chunks: event.chunks || 0,
                };
                const deduped = prev.filter((entry) => entry.documentId !== nextEntry.documentId);
                return [nextEntry, ...deduped].slice(0, 30);
              });
              // Auto-close after 2 seconds
              setTimeout(() => {
                onClose();
                resetState();
              }, 2000);
            }
          } catch {
            // Ignore malformed JSON lines
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setError(msg);
    } finally {
      setUploading(false);
    }
  }, [metadata, onClose]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) void processUpload(file);
    },
    [processUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void processUpload(file);
      // Reset input so the same file can be re-selected
      e.target.value = '';
    },
    [processUpload]
  );

  const handleRetry = () => {
    resetState();
    fileInputRef.current?.click();
  };

  return (
    <div
      className="overflow-hidden transition-all duration-300 ease-in-out"
      style={{
        maxHeight: isOpen ? `${contentHeight}px` : '0px',
        opacity: isOpen ? 1 : 0,
      }}
    >
      <div
        ref={containerRef}
        className="rounded-xl border border-[var(--border)] p-4 mb-4"
        style={{ background: 'var(--bg-card)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="text-sm font-medium text-[var(--fg)]">Upload Document</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--fg-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2">
          <p className="text-[10px] text-[var(--fg-muted)]">
            Uploads are indexed into the shared medical guideline corpus.
          </p>
        </div>

        <div className="mb-3 grid gap-2">
          <input
            type="text"
            value={metadata.source}
            onChange={(event) => setMetadata((prev) => ({ ...prev, source: event.target.value }))}
            placeholder="Source name (optional)"
            className="ui-control w-full px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="flex w-fit items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--fg-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span>{showAdvanced ? 'Hide' : 'Show'} advanced metadata</span>
            <svg className={`h-3 w-3 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        {showAdvanced ? (
          <div className="mb-3 grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={metadata.organization}
              onChange={(event) => setMetadata((prev) => ({ ...prev, organization: event.target.value }))}
              placeholder="Organization (optional)"
              className="ui-control w-full px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={metadata.publisher}
              onChange={(event) => setMetadata((prev) => ({ ...prev, publisher: event.target.value }))}
              placeholder="Publisher (optional)"
              className="ui-control w-full px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={metadata.guidelineType}
              onChange={(event) => setMetadata((prev) => ({ ...prev, guidelineType: event.target.value }))}
              placeholder="Guideline type (optional)"
              className="ui-control w-full px-3 py-2 text-xs"
            />
            <select
              value={metadata.specialty}
              onChange={(event) => setMetadata((prev) => ({ ...prev, specialty: event.target.value as 'general' | 'gastric' }))}
              className="ui-control w-full px-3 py-2 text-xs"
            >
              <option value="general">General</option>
              <option value="gastric">Gastric</option>
            </select>
            <input
              type="text"
              value={metadata.publicationDate}
              onChange={(event) => setMetadata((prev) => ({ ...prev, publicationDate: event.target.value }))}
              placeholder="Publication date (optional, YYYY-MM-DD)"
              className="ui-control w-full px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={metadata.evidenceLevel}
              onChange={(event) => setMetadata((prev) => ({ ...prev, evidenceLevel: event.target.value }))}
              placeholder="Evidence level (optional)"
              className="ui-control w-full px-3 py-2 text-xs"
            />
          </div>
        ) : null}

        {/* Drop zone */}
        {!uploading && !progress && (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`relative cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-all duration-200 ${
              isDragOver
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border-strong)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={handleFileSelect}
            />
            <svg
              className={`w-10 h-10 mx-auto mb-3 transition-colors ${
                isDragOver ? 'text-[var(--accent)]' : 'text-[var(--fg-muted)]'
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
            <p className="text-sm text-[var(--fg-secondary)]">
              {isDragOver ? 'Drop your PDF here' : 'Drag & drop a PDF, or click to browse'}
            </p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              PDF only, max 20MB
            </p>
          </div>
        )}

        {/* Progress */}
        {(uploading || progress) && !error && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--fg-secondary)]">
                {progress ? STAGE_LABELS[progress.stage] || progress.stage : 'Starting...'}
              </span>
              <span className="text-[var(--fg-muted)]">
                {progress?.progress ?? 0}%
              </span>
            </div>
            <div
              className="h-2 w-full rounded-full overflow-hidden"
              style={{ background: 'var(--bg-secondary)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${progress?.progress ?? 0}%`,
                  background:
                    progress?.stage === 'complete'
                      ? 'linear-gradient(90deg, #10b981, #34d399)'
                      : 'linear-gradient(90deg, var(--accent), var(--accent2))',
                }}
              />
            </div>
            {progress?.chunks !== undefined && progress.stage !== 'parsing' && (
              <p className="text-[10px] text-[var(--fg-muted)]">
                {progress.chunks} chunk{progress.chunks !== 1 ? 's' : ''} processed
              </p>
            )}
            {progress?.stage === 'complete' && (
              <div className="flex items-center gap-2 mt-2">
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm text-emerald-400">
                  Document uploaded and indexed successfully!
                </span>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm text-red-400">{error}</span>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--fg-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              style={{ background: 'var(--bg-secondary)' }}
            >
              Try again
            </button>
          </div>
        )}

        {/* Uploaded files list */}
        {uploadedFiles.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-[var(--fg-muted)] uppercase tracking-wider">Uploaded</p>
            {uploadedFiles.map((f) => (
              <div
                key={f.documentId}
                className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2"
                style={{ background: 'var(--bg-secondary)' }}
              >
                <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-xs text-[var(--fg-secondary)] truncate flex-1">{f.name}</span>
                <span className="text-[10px] text-[var(--fg-muted)] shrink-0">
                  {f.chunks} chunk{f.chunks !== 1 ? 's' : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
