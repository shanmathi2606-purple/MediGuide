'use client';

import { useState } from 'react';

export function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[var(--bg-secondary)] border-b border-[var(--border)] px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
          </span>
          <p className="text-xs text-[var(--fg-secondary)]">
            For informational purposes only. Not medical advice. Always consult a healthcare professional.
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-[var(--fg-muted)] hover:text-[var(--accent)] text-xs font-medium shrink-0 transition-colors duration-200 px-2 py-1 rounded-md hover:bg-[var(--accent-soft)]"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
