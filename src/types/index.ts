// src/types/index.ts

// === Chat Types ===

export interface Citation {
  id: number;
  source: string;
  page: number;
  section: string;
  excerpt: string;
  specialty?: Specialty;
  publisher?: string;
  guidelineType?: string;
  evidenceGrade?: string;
  evidenceLevel?: string;
  publicationDate?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  nonRagContent?: string;
  citations?: Citation[];
  actions?: ChatAction[];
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
export type Specialty = 'gastric' | 'general';

export interface UserPreferences {
  role: UserRole;
  mode: ContentMode;
  theme: Theme;
  specialty: Specialty;
  selectedModel?: string;
  ragEnabled?: boolean;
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
  specialty?: Specialty;
  publisher?: string;
  guidelineType?: string;
  publicationDate?: string;
  evidenceGrade?: string;
  evidenceLevel?: string;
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
  specialty?: Specialty;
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
  conversationHistory?: Pick<Message, 'role' | 'content'>[];
  role: UserRole;
  mode: ContentMode;
  specialty?: Specialty;
  ragEnabled?: boolean;
  model?: string;
}

export interface ChatAction {
  id: string;
  label: string;
  href: string;
  kind: 'compare' | 'pathway';
}

export interface StreamChunk {
  type: 'text' | 'citations' | 'error' | 'done';
  content?: string;
  citations?: Citation[];
  error?: string;
}

// === Diagnosis ===

export type DiagnosisTriage = 'emergency' | 'urgent' | 'routine';

export interface DiagnosisDifferential {
  diagnosis: string;
  confidence: number;
  rationale: string;
  supportingCitationIds: number[];
}

export interface DiagnosisTestRecommendation {
  test: string;
  purpose: string;
  urgency: 'urgent' | 'soon' | 'routine';
  expectedFinding: string;
  supportingCitationIds: number[];
}

export interface DiagnosisAssessment {
  clinicalSummary: string;
  triage: DiagnosisTriage;
  uncertaintyNote: string;
  likelyStage?: string;
  differentials: DiagnosisDifferential[];
  recommendedTests: DiagnosisTestRecommendation[];
  treatmentDirection: string;
  citations: Citation[];
}

export interface DiagnosisRequest {
  chiefComplaint: string;
  symptoms: string;
  duration: string;
  age?: number;
  sex?: string;
  comorbidities?: string;
  labs?: string;
  imaging?: string;
  additionalNotes?: string;
  role: UserRole;
  mode: ContentMode;
  specialty?: Specialty;
  model?: string;
}

// === Upload ===

export interface UploadProgressEvent {
  stage: 'parsing' | 'chunking' | 'embedding' | 'storing' | 'complete' | 'error';
  progress: number;
  chunks?: number;
  documentId?: string;
  error?: string;
}

// === Benchmark / Metrics ===

export type QuestionTopic =
  | 'staging'
  | 'chemotherapy'
  | 'surgery'
  | 'biomarkers'
  | 'immunotherapy'
  | 'epidemiology'
  | 'radiation'
  | 'endoscopy'
  | 'hereditary';

export interface SampleQuestion {
  id: number;
  question: string;
  topic: string;
  keyPhrases: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  reference_answer?: string;
  document?: string;
}

export interface BenchmarkResult {
  questionId: number;
  question: string;
  topic: string;
  ragCorrect: boolean;
  nonRagCorrect: boolean;
  ragTime: number;
  nonRagTime: number;
  ragCitations: number;
  ragAnswer: string;
  nonRagAnswer: string;
  ragBleu: number;
  nonRagBleu: number;
  ragPrecision: number;
  nonRagPrecision: number;
  ragRecall: number;
  nonRagRecall: number;
}

export interface BenchmarkSummary {
  ragAccuracy: number;
  nonRagAccuracy: number;
  avgRagTime: number;
  avgNonRagTime: number;
  citationCoverage: number;
  avgRagBleu: number;
  avgNonRagBleu: number;
  avgRagPrecision: number;
  avgNonRagPrecision: number;
  avgRagRecall: number;
  avgNonRagRecall: number;
  results: BenchmarkResult[];
  model: string;
  completedAt: string;
}

// === Models ===

export interface FreeModel {
  id: string;
  name: string;
  contextLength: number;
}
