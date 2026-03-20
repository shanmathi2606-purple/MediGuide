'use client';

import { useState } from 'react';

interface ChatInputProps {
  disabled?: boolean;
  onSend: (message: string) => Promise<void> | void;
}

export function ChatInput({ disabled, onSend }: ChatInputProps) {
  const [value, setValue] = useState('');

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    setValue('');
    await onSend(trimmed);
  };

  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-800 dark:bg-slate-950">
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            void submit();
          }
        }}
        placeholder="Ask about staging, surgery, systemic therapy, surveillance, or prognosis."
        className="min-h-28 w-full resize-none border-0 bg-transparent px-2 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
        disabled={disabled}
      />
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">Press Enter to send. Shift+Enter adds a new line.</p>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={disabled || !value.trim()}
          className="rounded-full bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700"
        >
          {disabled ? 'Streaming...' : 'Send'}
        </button>
      </div>
    </div>
  );
}
