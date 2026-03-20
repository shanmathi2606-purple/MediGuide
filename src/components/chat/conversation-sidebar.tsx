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
    <aside className="flex h-full w-full max-w-xs flex-col rounded-[2rem] border border-slate-200 bg-white/90 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Workspace</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Conversations</h2>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="rounded-full bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-500"
        >
          New
        </button>
      </div>

      <label className="mb-4 block">
        <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Audience</span>
        <select
          value={role}
          onChange={(event) => onRoleChange(event.target.value as UserRole)}
          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        >
          <option value="patient">Patient</option>
          <option value="student">Student</option>
          <option value="researcher">Researcher</option>
          <option value="doctor">Doctor</option>
        </select>
      </label>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {conversations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Your saved chats will appear here.
          </div>
        ) : (
          conversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              onClick={() => onSelect(conversation.id)}
              className={`w-full rounded-3xl px-4 py-3 text-left transition ${
                conversation.id === activeId
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <p className="line-clamp-2 text-sm font-medium">{conversation.title}</p>
              <p className={`mt-2 text-xs ${conversation.id === activeId ? 'text-slate-300' : 'text-slate-400'}`}>
                {new Date(conversation.updatedAt).toLocaleString()}
              </p>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
