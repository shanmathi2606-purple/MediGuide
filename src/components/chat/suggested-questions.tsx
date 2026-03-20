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
    <div className="flex flex-wrap gap-2">
      {QUESTIONS.map((question) => (
        <button
          key={question}
          type="button"
          onClick={() => onSelect(question)}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
        >
          {question}
        </button>
      ))}
    </div>
  );
}
