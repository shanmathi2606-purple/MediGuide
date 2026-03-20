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
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 shadow-[var(--shadow-md)]">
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
        className="min-h-28 w-full resize-none border-0 bg-transparent px-2 py-2 text-sm text-[var(--fg)] outline-none placeholder:text-stone-400"
        disabled={disabled}
      />
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="text-xs text-[var(--fg-muted)]">Press Enter to send. Shift+Enter adds a new line.</p>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={disabled || !value.trim()}
          className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {disabled ? 'Streaming...' : 'Send'}
        </button>
      </div>
    </div>
  );
}
