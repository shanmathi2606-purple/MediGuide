'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ChatAction, Citation, ContentMode, Message, Specialty, StoredConversation, StreamChunk, UserRole } from '@/types';
import {
  generateConversationTitle,
  getAllConversations,
  getConversation,
  isNearCapacity,
  saveConversation,
} from '@/stores/conversations';
import { getPreferences, savePreferences } from '@/stores/preferences';
import { recordQuestion } from '@/stores/stats';
import { gsap } from '@/lib/gsap-init';
import { ChatInput } from './chat-input';
import { CitationPopover } from './citation-popover';
import { ConversationSidebar } from './conversation-sidebar';
import { DocumentUpload } from './document-upload';
import { MessageBubble } from './message-bubble';
import { ModelSelector } from './model-selector';
import { ModeToggle } from './mode-toggle';
import { SplitResponse } from './split-response';
import { SuggestedQuestions } from './suggested-questions';
import { TypingIndicator } from './typing-indicator';
import { getSpecialtyConfig } from '@/lib/specialties';

function createConversationId() {
  return crypto.randomUUID();
}

function inferTopic(question: string, specialty: Specialty): string {
  const lower = question.toLowerCase();
  if (lower.includes('sedation') || lower.includes('icu')) return 'intensive care sedation';
  if (lower.includes('hypothermia') || lower.includes('perioperative')) return 'perioperative safety';
  if (lower.includes('monitor') || lower.includes('anaesthesia') || lower.includes('anesthesia')) return 'patient monitoring';
  if (lower.includes('diagnosis') || lower.includes('differential')) return 'diagnostic workflow';
  if (lower.includes('test') || lower.includes('biopsy') || lower.includes('imaging')) return 'confirmatory testing';
  if (lower.includes('treatment') || lower.includes('therapy') || lower.includes('management')) return 'treatment strategy';
  if (lower.includes('surveillance') || lower.includes('follow-up') || lower.includes('follow up')) return 'follow-up';
  if (lower.includes('adoption') || lower.includes('procurement') || lower.includes('rollout')) return 'device adoption';
  if (lower.includes('risk') || lower.includes('safety')) return 'risk mitigation';
  return specialty === 'gastric' ? 'gastric oncology workflow' : 'clinical workflow';
}

function inferStage(question: string): string | null {
  const lower = question.toLowerCase();
  if (lower.includes('stage iv') || lower.includes('stage 4')) return 'stage-iv';
  if (lower.includes('stage iii') || lower.includes('stage 3')) return 'stage-iii';
  if (lower.includes('stage ii') || lower.includes('stage 2')) return 'stage-ii';
  if (lower.includes('stage i') || lower.includes('stage 1')) return 'stage-i';
  return null;
}

function buildChatActions(question: string, citations: Citation[]): ChatAction[] {
  if (citations.length === 0) return [];

  const topic = inferTopic(question, 'general');
  const stage = inferStage(question);

  const actions: ChatAction[] = [
    {
      id: 'compare-strategies',
      label: 'Compare strategies',
      href: `/compare?topic=${encodeURIComponent(topic)}`,
      kind: 'compare',
    },
  ];

  actions.push({
    id: 'open-pathway',
    label: stage ? `Open ${stage.replace('stage-', 'Stage ').toUpperCase()} pathway` : 'Generate treatment pathway',
    href: stage
      ? `/pathways?stage=${encodeURIComponent(stage)}`
      : '/pathways',
    kind: 'pathway',
  });

  return actions;
}

export function ChatContainer() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [conversationId, setConversationId] = useState(createConversationId);
  const [specialty, setSpecialty] = useState<Specialty>('general');
  const [role, setRole] = useState<UserRole>('patient');
  const [mode, setMode] = useState<ContentMode>('simplified');
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ragEnabled, setRagEnabled] = useState(true);
  const [selectedModel, setSelectedModel] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [nonRagContent, setNonRagContent] = useState('');
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const emptyRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const sessionResponse = await fetch('/api/auth/session', { method: 'GET', cache: 'no-store' });
        const sessionPayload = (await sessionResponse.json()) as { authenticated?: boolean };
        if (!active) return;
        if (!sessionResponse.ok || !sessionPayload.authenticated) {
          router.replace('/login?next=%2Fchat&reason=auth-required');
          return;
        }
      } catch {
        if (!active) return;
        router.replace('/login?next=%2Fchat&reason=auth-required');
        return;
      }

      const prefs = getPreferences();
      setSpecialty('general');
      setRole(prefs.role);
      setMode(prefs.mode);
      setRagEnabled(prefs.ragEnabled !== false);
      if (prefs.selectedModel) setSelectedModel(prefs.selectedModel);
      await refreshConversations();
      const near = await isNearCapacity();
      if (active && near) {
        setCapacityWarning('Nearing the 200-conversation cap. Oldest chats will roll off automatically.');
      }
    })();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  useEffect(() => {
    if (messages.length > 0 || !emptyRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(emptyRef.current, { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out' });
    }, emptyRef);
    return () => ctx.revert();
  }, [messages.length]);

  // Ambient floating particles
  useEffect(() => {
    if (!particlesRef.current) return;
    const container = particlesRef.current;
    const particles: HTMLDivElement[] = [];

    for (let i = 0; i < 20; i++) {
      const p = document.createElement('div');
      const size = Math.random() * 3 + 1;
      p.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        background: ${Math.random() > 0.5 ? 'rgba(0,212,255,0.3)' : 'rgba(139,92,246,0.25)'};
        pointer-events: none;
        left: ${Math.random() * 100}%;
        top: ${Math.random() * 100}%;
      `;
      container.appendChild(p);
      particles.push(p);

      gsap.to(p, {
        y: `random(-80, 80)`,
        x: `random(-40, 40)`,
        opacity: `random(0.1, 0.5)`,
        duration: `random(8, 16)`,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: Math.random() * 4,
      });
    }

    return () => {
      particles.forEach((p) => {
        gsap.killTweensOf(p);
        p.remove();
      });
    };
  }, []);

  async function refreshConversations() {
    setConversations(await getAllConversations());
  }

  function handleNewChat() {
    setMessages([]);
    setConversationId(createConversationId());
  }

  async function handleSelectConversation(id: string) {
    const c = await getConversation(id);
    if (!c) return;
    setConversationId(c.id);
    setMessages(c.messages);
    setSidebarOpen(false);
  }

  function handleRoleChange(r: UserRole) { setRole(r); savePreferences({ role: r }); }
  function handleModeChange(m: ContentMode) { setMode(m); savePreferences({ mode: m }); }

  function handleRagToggle() {
    const next = !ragEnabled;
    setRagEnabled(next);
    savePreferences({ ragEnabled: next });
  }

  function handleModelChange(model: string) {
    setSelectedModel(model);
    savePreferences({ selectedModel: model });
  }

  async function exportConversation() {
    if (!messages.length) return;
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: conversations.find((c) => c.id === conversationId)?.title ?? `${specialtyConfig.assistantName} Conversation`,
        messages,
        citations: messages.flatMap((m) => m.citations ?? []),
      }),
    });
    if (!response.ok) return;
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${specialtyConfig.assistantName.toLowerCase().replace(/\s+/g, '-')}-${conversationId.slice(0, 8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Helper to stream from a fetch response
  async function streamResponse(
    res: Response,
    onText: (text: string) => void,
    onCitations?: (c: Citation[]) => void,
  ) {
    if (!res.ok || !res.body) throw new Error('Failed to stream');
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = '';
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });
        const events = sseBuffer.split('\n\n');
        sseBuffer = events.pop() ?? '';
        for (const event of events) {
          const dataLine = event.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          let chunk: StreamChunk;
          try { chunk = JSON.parse(dataLine.slice(6)) as StreamChunk; } catch { continue; }
          if (chunk.type === 'text' && chunk.content) onText(chunk.content);
          if (chunk.type === 'citations' && chunk.citations && onCitations) onCitations(chunk.citations);
          if (chunk.type === 'error') throw new Error(chunk.error || 'Stream error');
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  async function handleSend(content: string) {
    const prev = messages;
    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content, timestamp: new Date().toISOString() };
    const asstId = crypto.randomUUID();
    const asstMsg: Message = { id: asstId, role: 'assistant', content: '', timestamp: new Date().toISOString() };

    setMessages([...prev, userMsg, asstMsg]);
    setIsStreaming(true);
    setNonRagContent('');
    setStreamingMsgId(asstId);

    const abortRag = new AbortController();
    const abortNonRag = new AbortController();

    let fullContent = '';
    let fullNonRag = '';
    let citations: Citation[] = [];
    let actions: ChatAction[] = [];

    const baseBody = {
      message: content,
      conversationHistory: prev.map((m) => ({ role: m.role, content: m.content })),
      role,
      mode,
      specialty: 'general' as const,
      model: selectedModel || undefined,
    };

    try {
      if (ragEnabled) {
        // Fire both RAG and Non-RAG in parallel
        const [ragRes, nonRagRes] = await Promise.all([
          fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...baseBody, ragEnabled: true }),
            signal: abortRag.signal,
          }),
          fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...baseBody, ragEnabled: false }),
            signal: abortNonRag.signal,
          }),
        ]);

        await Promise.all([
          streamResponse(
            ragRes,
            (text) => {
              fullContent += text;
              setMessages((cur) => cur.map((m) => m.id === asstId ? { ...m, content: fullContent } : m));
            },
            (c) => {
              citations = c;
              actions = buildChatActions(content, citations);
              setMessages((cur) => cur.map((m) => m.id === asstId ? { ...m, citations, actions } : m));
            },
          ),
          streamResponse(
            nonRagRes,
            (text) => {
              fullNonRag += text;
              setNonRagContent(fullNonRag);
            },
          ),
        ]);
      } else {
        // Non-RAG only
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...baseBody, ragEnabled: false }),
          signal: abortNonRag.signal,
        });
        await streamResponse(
          res,
          (text) => {
            fullContent += text;
            setMessages((cur) => cur.map((m) => m.id === asstId ? { ...m, content: fullContent } : m));
          },
        );
      }

      if (ragEnabled && fullContent.trim().length === 0) {
        fullContent =
          'RAG mode could not produce a grounded response for this prompt. Try a more specific query, switch specialty/source context, choose another model, or turn RAG off for a general response.';
        setMessages((cur) => cur.map((m) => (m.id === asstId ? { ...m, content: fullContent } : m)));
      }

      // Save conversation
      const finalMsg: Message = { ...asstMsg, content: fullContent, nonRagContent: ragEnabled ? fullNonRag : undefined, citations, actions };
      const allMsgs = [...prev, userMsg, finalMsg];
      setMessages(allMsgs);
      const existing = conversations.find((c) => c.id === conversationId);
      await saveConversation({
        id: conversationId,
        title: existing?.title ?? generateConversationTitle(content),
        messages: allMsgs,
        createdAt: existing?.createdAt ?? userMsg.timestamp,
        updatedAt: new Date().toISOString(),
      });
      await recordQuestion(content, citations.map((c) => c.source), conversationId);
      await refreshConversations();
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      console.error('Chat failed:', err);
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setMessages((cur) =>
        cur.map((m) =>
          m.id === asstId
            ? { ...m, content: fullContent || message }
            : m,
        ),
      );
    } finally {
      setIsStreaming(false);
      setStreamingMsgId(null);
    }
  }

  // Show typing indicator instead of the empty assistant bubble while streaming
  const displayMessages = isStreaming
    ? messages.filter((m) => !(m.role === 'assistant' && m.content === ''))
    : messages;
  const specialtyConfig = getSpecialtyConfig(specialty);
  const sourceBadgeText = specialtyConfig.compareSources
    .slice(0, 3)
    .map((source) => source.label.replace(/ Guidelines?/gi, '').replace(/: .+$/, ''))
    .join(' / ');
  const uploadHint = 'Ask medical guideline questions. Answers in RAG mode stay grounded to retrieved indexed documents.';

  return (
    <div className="fixed inset-0 z-40 flex overflow-hidden" style={{ background: 'var(--bg)', top: '64px' }}>
      {/* ── Ambient particles background ── */}
      <div
        ref={particlesRef}
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        style={{ top: '64px' }}
      />

      {/* ── Sidebar overlay (mobile) ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className={`fixed inset-y-0 left-0 top-16 z-50 w-72 transform transition-transform duration-300 ease-out lg:relative lg:inset-y-auto lg:left-auto lg:top-0 lg:z-auto lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)' }}
      >
        <ConversationSidebar
          activeId={conversationId}
          conversations={conversations}
          role={role}
          onNew={handleNewChat}
          onSelect={handleSelectConversation}
          onRoleChange={handleRoleChange}
        />
      </aside>

      {/* ── Main chat area ── */}
      <div className="flex flex-1 flex-col min-w-0 relative z-10">
        {/* Top bar */}
        <header
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 shrink-0 backdrop-blur-sm"
          style={{ borderBottom: '1px solid var(--border)', background: 'var(--header-overlay)' }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-2 text-[var(--fg-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] lg:hidden"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          <div>
              <h1 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--fg)]">
                MediGuide AI
              </h1>
              <p className="text-xs text-[var(--fg-muted)]">{specialtyConfig.label} guidelines Q&A</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 min-w-0">
            {isStreaming && (
              <div className="flex items-center gap-1.5 text-[10px] text-[var(--accent)] mr-2">
                <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
                Generating
              </div>
            )}
            <ModelSelector selectedModel={selectedModel} onModelChange={handleModelChange} />
            <ModeToggle mode={mode} onChange={handleModeChange} />
            <button
              type="button"
              onClick={handleRagToggle}
              className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium transition hover:border-[var(--accent)]/40"
            >
              <span className={ragEnabled ? 'text-[var(--accent)]' : 'text-[var(--fg-muted)]'}>RAG</span>
              <div className={`relative w-8 h-4 rounded-full transition-colors ${ragEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--bg-secondary)]'}`}>
                <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${ragEnabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
              </div>
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(!uploadOpen)}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Upload
            </button>
            <button
              type="button"
              onClick={() => void exportConversation()}
              disabled={!messages.length}
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition hover:border-[var(--accent)]/40 hover:text-[var(--accent)] disabled:opacity-40 disabled:pointer-events-none"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              PDF
            </button>
          </div>
        </header>

        {/* Document upload panel */}
        <div className="px-4">
          <DocumentUpload
            isOpen={uploadOpen}
            onClose={() => setUploadOpen(false)}
          />
        </div>

        {/* Capacity warning */}
        {capacityWarning && (
          <div
            className="mx-4 mt-3 rounded-lg border px-3 py-2 text-xs text-[var(--fg-secondary)]"
            style={{ background: 'var(--amber-soft)', borderColor: 'color-mix(in srgb, var(--amber) 44%, var(--border))' }}
          >
            {capacityWarning}
          </div>
        )}

        {/* ── Messages area ── */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {messages.length === 0 ? (
            <div ref={emptyRef} className="flex flex-col items-center justify-center h-full px-4 py-16">
              {/* Animated logo */}
              <div className="relative mb-8">
                {/* Outer glow ring */}
                <div
                  className="absolute -inset-6 rounded-full animate-spin"
                  style={{
                    border: '1px solid transparent',
                    borderTopColor: 'rgba(0,212,255,0.3)',
                    borderBottomColor: 'rgba(139,92,246,0.2)',
                    animationDuration: '8s',
                  }}
                />
                <div
                  className="absolute -inset-3 rounded-full animate-spin"
                  style={{
                    border: '1px solid transparent',
                    borderLeftColor: 'rgba(0,212,255,0.2)',
                    borderRightColor: 'rgba(139,92,246,0.15)',
                    animationDuration: '12s',
                    animationDirection: 'reverse',
                  }}
                />
                <div className="relative w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'var(--accent-soft)', border: '1px solid rgba(0,212,255,0.1)' }}>
                  <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth={1.5}>
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" strokeOpacity={0.3} />
                    <path d="M8 12h8M12 8v8" strokeLinecap="round" />
                    <circle cx="12" cy="12" r="3" strokeOpacity={0.5} />
                  </svg>
                </div>
                <div className="absolute -inset-4 rounded-full opacity-40 blur-xl" style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.15), transparent)' }} />
              </div>

              <h2 className="text-xl font-[family-name:var(--font-display)] font-semibold text-[var(--fg)] mb-2">
                What can I help you with?
              </h2>
              <p className="text-sm text-[var(--fg-muted)] text-center max-w-md mb-3">
                {uploadHint}
              </p>

              {/* Feature badges */}
              <div className="flex flex-wrap justify-center gap-2 mb-8">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold border"
                  style={{
                    color: 'color-mix(in srgb, var(--accent) 80%, var(--fg) 20%)',
                    borderColor: 'color-mix(in srgb, var(--accent) 36%, var(--border))',
                    background: 'color-mix(in srgb, var(--accent-soft) 70%, var(--bg-card))',
                  }}
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  {sourceBadgeText}
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold border"
                  style={{
                    color: 'color-mix(in srgb, var(--accent2) 82%, var(--fg) 18%)',
                    borderColor: 'color-mix(in srgb, var(--accent2) 38%, var(--border))',
                    background: 'color-mix(in srgb, var(--accent2-soft) 72%, var(--bg-card))',
                  }}
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                  Document Grounding
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold border"
                  style={{
                    color: 'color-mix(in srgb, var(--amber) 84%, var(--fg) 16%)',
                    borderColor: 'color-mix(in srgb, var(--amber) 36%, var(--border))',
                    background: 'color-mix(in srgb, var(--amber-soft) 72%, var(--bg-card))',
                  }}
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Cited Answers
                </span>
              </div>

              <SuggestedQuestions specialty={specialty} onSelect={(q) => void handleSend(q)} />
            </div>
          ) : (
            <div className="mx-auto max-w-3xl px-4 py-6 space-y-1">
              {displayMessages.map((message) => {
                const streamedNonRag = message.id === streamingMsgId ? nonRagContent : (message.nonRagContent || '');
                const showSplit = message.role === 'assistant' && ragEnabled && !!streamedNonRag;

                if (showSplit) {
                  return (
                    <SplitResponse
                      key={message.id}
                      ragContent={message.content}
                      nonRagContent={streamedNonRag}
                      ragCitations={message.citations || []}
                      isStreaming={message.id === streamingMsgId && isStreaming}
                      onCitationClick={setSelectedCitation}
                    />
                  );
                }

                const messageForView: Message =
                  message.role === 'assistant' && !ragEnabled && !!message.nonRagContent
                    ? {
                        ...message,
                        content: message.nonRagContent,
                        citations: undefined,
                        actions: undefined,
                      }
                    : message;

                return (
                  <MessageBubble
                    key={message.id}
                    message={messageForView}
                    onCitationClick={setSelectedCitation}
                    onActionClick={(action) => router.push(action.href)}
                  />
                );
              })}
              {isStreaming && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ── Input bar — pinned to bottom ── */}
        <div className="shrink-0 px-4 pb-4 pt-2 relative z-10" style={{ background: 'linear-gradient(to top, var(--bg) 80%, transparent)' }}>
          <div className="mx-auto max-w-3xl">
            <ChatInput
              onSend={handleSend}
              disabled={isStreaming}
              placeholder="Ask anything about medical guidelines and evidence..."
            />
            <p className="text-center mt-2 text-[10px] text-[var(--fg-muted)] opacity-60">
              {specialtyConfig.assistantName} can make mistakes. Verify critical medical decisions with healthcare professionals.
            </p>
          </div>
        </div>
      </div>

      {/* Citation popover */}
      {selectedCitation && (
        <CitationPopover citation={selectedCitation} onClose={() => setSelectedCitation(null)} />
      )}
    </div>
  );
}
