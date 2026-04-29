'use client';

import { useRef, useState } from 'react';

interface ChatInputProps {
  disabled?: boolean;
  placeholder?: string;
  onSend: (message: string) => Promise<void> | void;
}

export function ChatInput({ disabled, placeholder, onSend }: ChatInputProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  };

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    await onSend(trimmed);
  };

  const charCount = value.length;

  return (
    <div
      className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2.5 transition-all duration-200 focus-within:border-[var(--accent)]/45 focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--accent)_16%,transparent)] min-w-0"
      style={{ background: 'var(--bg-card)' }}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => { setValue(e.target.value); autoResize(); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void submit();
          }
        }}
        placeholder={placeholder ?? 'Ask about clinical guidelines...'}
        rows={1}
        className="chat-input-textarea min-w-0 flex-1 h-6 resize-none border-0 bg-transparent px-1 py-0 text-sm text-[var(--fg)] outline-none placeholder:text-[var(--fg-muted)] leading-6 appearance-none ring-0 focus:ring-0 focus:outline-none focus-visible:shadow-none"
        style={{ maxHeight: '160px' }}
        disabled={disabled}
      />

      {/* Character count */}
      {charCount > 0 && (
        <span className="text-[9px] text-[var(--fg-muted)] self-center tabular-nums shrink-0">
          {charCount}
        </span>
      )}

      {/* Keyboard hint */}
      {!value.trim() && !disabled && (
        <span className="hidden sm:flex items-center gap-1 text-[10px] text-[var(--fg-secondary)] self-center shrink-0 opacity-80">
          <kbd className="px-1 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-secondary)] text-[8px] font-mono text-[var(--fg-secondary)]">Enter</kbd>
          to send
        </span>
      )}

      <button
        type="button"
        onClick={() => void submit()}
        disabled={disabled || !value.trim()}
        className="shrink-0 rounded-xl border border-transparent p-2.5 transition-all duration-200 disabled:opacity-100 hover:scale-105 active:scale-95 focus-visible:outline-none"
        style={{
          background: disabled || !value.trim()
            ? 'color-mix(in srgb, var(--bg-secondary) 85%, var(--bg-card))'
            : 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
          borderColor: disabled || !value.trim() ? 'var(--border-strong)' : 'transparent',
          color: disabled || !value.trim() ? 'var(--fg-secondary)' : 'var(--on-accent)',
          boxShadow: disabled || !value.trim() ? 'none' : '0 2px 12px var(--accent-glow)',
        }}
      >
        {disabled ? (
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
          </svg>
        )}
      </button>
    </div>
  );
}
