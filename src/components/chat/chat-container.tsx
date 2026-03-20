'use client';

import { useEffect, useRef, useState } from 'react';
import type { Citation, ContentMode, Message, StoredConversation, StreamChunk, UserRole } from '@/types';
import {
  generateConversationTitle,
  getAllConversations,
  getConversation,
  isNearCapacity,
  saveConversation,
} from '@/stores/conversations';
import { getPreferences, savePreferences } from '@/stores/preferences';
import { recordQuestion } from '@/stores/stats';
import { ChatInput } from './chat-input';
import { CitationPopover } from './citation-popover';
import { ConversationSidebar } from './conversation-sidebar';
import { MessageBubble } from './message-bubble';
import { ModeToggle } from './mode-toggle';
import { SuggestedQuestions } from './suggested-questions';

function createConversationId() {
  return crypto.randomUUID();
}

export function ChatContainer() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [conversationId, setConversationId] = useState(createConversationId);
  const [role, setRole] = useState<UserRole>('patient');
  const [mode, setMode] = useState<ContentMode>('simplified');
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefs = getPreferences();
    setRole(prefs.role);
    setMode(prefs.mode);
    void refreshConversations();
    void isNearCapacity().then((near) => {
      if (near) {
        setCapacityWarning('Local storage is nearing the 200-conversation cap. Oldest chats will roll off automatically.');
      }
    });
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  async function refreshConversations() {
    const nextConversations = await getAllConversations();
    setConversations(nextConversations);
  }

  function handleNewChat() {
    setMessages([]);
    setConversationId(createConversationId());
  }

  async function handleSelectConversation(id: string) {
    const conversation = await getConversation(id);
    if (!conversation) return;
    setConversationId(conversation.id);
    setMessages(conversation.messages);
  }

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    savePreferences({ role: nextRole });
  }

  function handleModeChange(nextMode: ContentMode) {
    setMode(nextMode);
    savePreferences({ mode: nextMode });
  }

  async function exportConversation() {
    if (!messages.length) return;

    const response = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: conversations.find((item) => item.id === conversationId)?.title ?? 'GastroGuide AI Conversation',
        messages,
        citations: messages.flatMap((message) => message.citations ?? []),
      }),
    });

    if (!response.ok) return;

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `gastroguide-${conversationId.slice(0, 8)}.pdf`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleSend(content: string) {
    const previousMessages = messages;
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };
    const assistantId = crypto.randomUUID();
    const assistantMessage: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    setMessages([...previousMessages, userMessage, assistantMessage]);
    setIsStreaming(true);

    let fullContent = '';
    let citations: Citation[] = [];
    let sseBuffer = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          conversationHistory: previousMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          role,
          mode,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Failed to stream response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const events = sseBuffer.split('\n\n');
        sseBuffer = events.pop() ?? '';

        for (const event of events) {
          const dataLine = event
            .split('\n')
            .find((line) => line.startsWith('data: '));

          if (!dataLine) continue;

          const chunk = JSON.parse(dataLine.slice(6)) as StreamChunk;

          if (chunk.type === 'text' && chunk.content) {
            fullContent += chunk.content;
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId ? { ...message, content: fullContent } : message,
              ),
            );
          }

          if (chunk.type === 'citations' && chunk.citations) {
            citations = chunk.citations;
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId ? { ...message, citations } : message,
              ),
            );
          }

          if (chunk.type === 'error') {
            throw new Error(chunk.error || 'Streaming interrupted');
          }
        }
      }

      const allMessages = [
        ...previousMessages,
        userMessage,
        { ...assistantMessage, content: fullContent, citations },
      ];
      const existingConversation = conversations.find((conversation) => conversation.id === conversationId);

      await saveConversation({
        id: conversationId,
        title: existingConversation?.title ?? generateConversationTitle(content),
        messages: allMessages,
        createdAt: existingConversation?.createdAt ?? userMessage.timestamp,
        updatedAt: new Date().toISOString(),
      });

      await recordQuestion(
        content,
        citations.map((citation) => citation.source),
        conversationId,
      );
      await refreshConversations();
    } catch {
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content: fullContent
                  ? `${fullContent}\n\n---\nResponse interrupted. Try asking again.`
                  : 'Sorry, something went wrong. Please try again.',
              }
            : message,
        ),
      );
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-7xl gap-6 px-4 py-6 lg:px-6">
      <div className="hidden lg:block">
        <ConversationSidebar
          activeId={conversationId}
          conversations={conversations}
          role={role}
          onNew={handleNewChat}
          onSelect={handleSelectConversation}
          onRoleChange={handleRoleChange}
        />
      </div>

      <section className="flex min-w-0 flex-1 flex-col rounded-[2rem] border border-slate-200 bg-[linear-gradient(180deg,rgba(240,253,250,0.95),rgba(255,255,255,0.98))] p-4 shadow-sm dark:border-slate-800 dark:bg-[linear-gradient(180deg,rgba(15,23,42,0.95),rgba(2,6,23,0.98))]">
        <div className="mb-4 flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-teal-600 dark:text-teal-300">
              Task 16
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">Clinical Q&A</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Ask in clinical mode for guideline-style answers or switch to simplified mode for patient-friendly explanations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ModeToggle mode={mode} onChange={handleModeChange} />
            <button
              type="button"
              onClick={() => void exportConversation()}
              disabled={!messages.length}
              className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-400 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
            >
              Export PDF
            </button>
          </div>
        </div>

        {capacityWarning ? (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            {capacityWarning}
          </div>
        ) : null}

        <div className="mb-4 lg:hidden">
          <ConversationSidebar
            activeId={conversationId}
            conversations={conversations}
            role={role}
            onNew={handleNewChat}
            onSelect={handleSelectConversation}
            onRoleChange={handleRoleChange}
          />
        </div>

        <SuggestedQuestions onSelect={(question) => void handleSend(question)} />

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto rounded-[2rem] bg-white/70 p-4 dark:bg-slate-950/40">
          {messages.length === 0 ? (
            <div className="flex h-full min-h-64 items-center justify-center rounded-[2rem] border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Start with a focused question about diagnosis, staging, treatment sequencing, biomarkers, or survivorship.
            </div>
          ) : (
            messages.map((message) => (
              <MessageBubble key={message.id} message={message} onCitationClick={setSelectedCitation} />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="mt-4">
          <ChatInput onSend={handleSend} disabled={isStreaming} />
        </div>
      </section>

      {selectedCitation ? (
        <CitationPopover citation={selectedCitation} onClose={() => setSelectedCitation(null)} />
      ) : null}
    </div>
  );
}
