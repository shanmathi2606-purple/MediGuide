'use client';

const QUESTIONS = [
  'What is recommended for stage III resectable gastric cancer?',
  'How do NCCN and ESMO differ on perioperative chemotherapy?',
  'Explain HER2 testing in simple terms.',
  'When is palliative care discussed in advanced disease?',
];

interface SuggestedQuestionsProps {
  onSelect: (question: string) => void;
}

export function SuggestedQuestions({ onSelect }: SuggestedQuestionsProps) {
  return (
    <div>
      <h3 className="mb-3 font-[family-name:var(--font-display)] text-sm font-medium text-[var(--fg-muted)]">
        Suggested questions
      </h3>
      <div className="flex flex-wrap gap-2">
        {QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => onSelect(question)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2 text-sm text-[var(--fg-secondary)] transition hover:border-[var(--accent-glow)] hover:bg-[var(--accent-soft)] hover:shadow-[var(--shadow-sm)]"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}
