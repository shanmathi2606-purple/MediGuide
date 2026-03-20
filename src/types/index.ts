// src/types/index.ts

// === Chat Types ===

export interface Citation {
  id: number;
  source: string;
  page: number;
  section: string;
  excerpt: string;
  evidenceGrade?: string;
  publicationDate?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  timestamp: string;
}

export interface StoredConversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

// === User Preferences ===

export type UserRole = 'doctor' | 'researcher' | 'student' | 'patient';
export type ContentMode = 'clinical' | 'simplified';
export type Theme = 'light' | 'dark';

export interface UserPreferences {
  role: UserRole;
  mode: ContentMode;
  theme: Theme;
}

// === Dashboard ===

export interface DashboardStats {
  totalQuestions: number;
  topicCounts: Record<string, number>;
  sourceCounts: Record<string, number>;
  recentConversations: string[];
}

// === RAG Pipeline ===

export interface DocumentChunk {
  id: string;
  content: string;
  metadata: ChunkMetadata;
}

export interface ChunkMetadata {
  source: string;
  organization: string;
  page: number;
  section: string;
  publicationDate?: string;
  evidenceGrade?: string;
}

export interface RankedChunk extends DocumentChunk {
  score: number;
}

export interface RAGResponse {
  answer: string;
  citations: Citation[];
}

// === Treatment Pathways ===

export type TreatmentType = 'surgery' | 'chemotherapy' | 'radiation' | 'palliative' | 'diagnosis' | 'staging' | 'followup';

export interface PathwayNode {
  id: string;
  label: string;
  description: string;
  type: TreatmentType;
  guidelineRef: string;
  citations: Citation[];
}

export interface PathwayEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  condition?: string;
}

export interface StagePathway {
  stage: string;
  title: string;
  description: string;
  nodes: PathwayNode[];
  edges: PathwayEdge[];
}

// === Comparison ===

export interface ComparisonRequest {
  sourceA: string;
  sourceB: string;
  topic: string;
}

export interface ComparisonCell {
  aspect: string;
  sourceA: string;
  sourceB: string;
  citationA?: Citation;
  citationB?: Citation;
  agreement: 'agree' | 'differ' | 'partial';
}

export interface ComparisonResult {
  topic: string;
  sourceA: string;
  sourceB: string;
  rows: ComparisonCell[];
}

// === API ===

export interface ChatRequest {
  message: string;
  conversationHistory: Pick<Message, 'role' | 'content'>[];
  role: UserRole;
  mode: ContentMode;
}

export interface StreamChunk {
  type: 'text' | 'citations' | 'error' | 'done';
  content?: string;
  citations?: Citation[];
  error?: string;
}
