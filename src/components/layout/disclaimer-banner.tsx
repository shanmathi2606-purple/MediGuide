'use client';

import { useState } from 'react';

export function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[var(--accent-soft)] border-b border-[var(--border)] px-4 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
          <p className="text-xs text-[var(--fg-secondary)]">
            For informational purposes only. Not medical advice. Always consult a healthcare professional.
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-[var(--fg-muted)] hover:text-[var(--accent)] text-xs font-medium shrink-0 transition-colors duration-200"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
