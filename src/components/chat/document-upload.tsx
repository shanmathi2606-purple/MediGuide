'use client';

import { useCallback, useRef, useState } from 'react';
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

const STAGE_LABELS: Record<string, string> = {
  parsing: 'Parsing...',
  chunking: 'Chunking...',
  embedding: 'Embedding...',
  storing: 'Storing...',
  complete: 'Complete!',
};

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export function DocumentUpload({ isOpen, onClose }: DocumentUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgressEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
              setUploadedFiles((prev) => [
                ...prev,
                {
                  name: file.name,
                  documentId: event.documentId || '',
                  chunks: event.chunks || 0,
                },
              ]);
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
  }, [onClose]);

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
        maxHeight: isOpen ? '500px' : '0px',
        opacity: isOpen ? 1 : 0,
      }}
    >
      <div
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
