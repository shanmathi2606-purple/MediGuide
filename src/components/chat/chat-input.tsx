'use client';

import { useRef, useState } from 'react';

interface ChatInputProps {
  disabled?: boolean;
  onSend: (message: string) => Promise<void> | void;
}

export function ChatInput({ disabled, onSend }: ChatInputProps) {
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
      className="relative flex items-end gap-2 rounded-2xl border border-[var(--border)] px-4 py-3 transition-all duration-300 focus-within:border-[var(--accent)]/50 focus-within:shadow-[0_0_24px_rgba(0,212,255,0.08)]"
      style={{ background: 'var(--bg-card)' }}
    >
      {/* Animated border glow on focus */}
      <div className="absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 pointer-events-none focus-within-glow"
        style={{ boxShadow: '0 0 30px rgba(0,212,255,0.06), inset 0 0 30px rgba(0,212,255,0.02)' }}
      />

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
        placeholder="Ask anything about gastric cancer guidelines..."
        rows={1}
        className="flex-1 resize-none border-0 bg-transparent text-sm text-[var(--fg)] outline-none placeholder:text-[var(--fg-muted)] leading-6"
        style={{ maxHeight: '160px' }}
        disabled={disabled}
      />

      {/* Character count */}
      {charCount > 0 && (
        <span className="text-[9px] text-[var(--fg-muted)] self-end mb-1 tabular-nums shrink-0">
          {charCount}
        </span>
      )}

      {/* Keyboard hint */}
      {!value.trim() && !disabled && (
        <span className="hidden sm:flex items-center gap-1 text-[9px] text-[var(--fg-muted)] self-end mb-1 shrink-0 opacity-50">
          <kbd className="px-1 py-0.5 rounded border border-[var(--border)] text-[8px] font-mono">Enter</kbd>
          to send
        </span>
      )}

      <button
        type="button"
        onClick={() => void submit()}
        disabled={disabled || !value.trim()}
        className="shrink-0 rounded-xl p-2.5 transition-all duration-200 disabled:opacity-30 hover:scale-105 active:scale-95"
        style={{
          background: disabled || !value.trim() ? 'var(--accent-soft)' : 'linear-gradient(135deg, #00d4ff, #0891b2)',
          color: disabled || !value.trim() ? 'var(--fg-muted)' : '#060a14',
          boxShadow: disabled || !value.trim() ? 'none' : '0 2px 12px rgba(0,212,255,0.3)',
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
