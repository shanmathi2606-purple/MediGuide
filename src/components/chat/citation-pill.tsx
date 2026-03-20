'use client';

import type { Citation } from '@/types';

interface CitationPillProps {
  citation: Citation;
  onClick: (citation: Citation) => void;
}

export function CitationPill({ citation, onClick }: CitationPillProps) {
  return (
    <button
      type="button"
      className="citation-pill"
      aria-label={`Open citation ${citation.id} from ${citation.source}`}
      onClick={() => onClick(citation)}
    >
      {citation.id}
    </button>
  );
}
