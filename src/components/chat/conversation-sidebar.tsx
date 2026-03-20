'use client';

import type { StoredConversation, UserRole } from '@/types';

interface ConversationSidebarProps {
  activeId: string;
  conversations: StoredConversation[];
  role: UserRole;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRoleChange: (role: UserRole) => void;
}

export function ConversationSidebar({
  activeId,
  conversations,
  role,
  onNew,
  onSelect,
  onRoleChange,
}: ConversationSidebarProps) {
  return (
    <aside className="flex h-full w-full max-w-xs flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4 shadow-[var(--shadow-sm)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--fg-muted)]">Workspace</p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--fg)]">Conversations</h2>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
        >
          New
        </button>
      </div>

      <label className="mb-4 block">
        <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.25em] text-[var(--fg-muted)]">Audience</span>
        <select
          value={role}
          onChange={(event) => onRoleChange(event.target.value as UserRole)}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-3 text-sm text-[var(--fg)] outline-none"
        >
          <option value="patient">Patient</option>
          <option value="student">Student</option>
          <option value="researcher">Researcher</option>
          <option value="doctor">Doctor</option>
        </select>
      </label>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {conversations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] px-4 py-6 text-sm text-[var(--fg-muted)]">
            Your saved chats will appear here.
          </div>
        ) : (
          conversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              onClick={() => onSelect(conversation.id)}
              className={`w-full rounded-xl px-4 py-3 text-left transition ${
                conversation.id === activeId
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--fg-secondary)] hover:bg-[var(--bg-card)]'
              }`}
            >
              <p className="line-clamp-2 text-sm font-medium">{conversation.title}</p>
              <p className={`mt-2 text-xs ${conversation.id === activeId ? 'text-[var(--accent-text)] opacity-70' : 'text-[var(--fg-muted)]'}`}>
                {new Date(conversation.updatedAt).toLocaleString()}
              </p>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
