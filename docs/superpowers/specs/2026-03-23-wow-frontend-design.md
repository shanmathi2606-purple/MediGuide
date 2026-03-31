# Wow-Factor Frontend Overhaul — Design Spec

**Date:** 2026-03-23
**Status:** Approved

## Overview

Transform the gastric-cancer-rag frontend into a jaw-dropping experience that demonstrates RAG vs Non-RAG capabilities with document upload, split-screen comparison, benchmark metrics, and multi-LLM support.

## Requirements

1. Document upload dropbox inside chat page (drag-and-drop PDF, real-time ingestion with progress)
2. Split-screen dual view: RAG ON (left, cyan) vs RAG OFF (right, violet) streaming simultaneously
3. RAG ON/OFF toggle — when OFF, single-column non-RAG only; when ON, split view
4. Metrics/benchmark page with animated scorecard + charts + detail table + export
5. Multi-LLM selector — free OpenRouter models only (`:free` suffix)
6. Three metrics: Accuracy, Response Time, Citation Coverage

## Architecture

### Modified Files

- `src/components/chat/chat-container.tsx` — major rework: split-screen, upload panel, model selector
- `src/components/chat/chat-input.tsx` — sends to both RAG and non-RAG endpoints
- `src/app/api/chat/route.ts` — accept `ragEnabled` and `model` params; non-RAG path skips retrieval
- `src/lib/rag.ts` — add `directQuery()` function for non-RAG path
- `src/lib/gemini.ts` — `openRouterChat` gains optional `model` param (defaults to `CHAT_MODEL`); `streamChat` passes it through. `generateComparison`, `generatePathway`, `rerankChunks` remain on default model.
- `src/lib/pdf-parser.ts` — add `parsePDFBuffer(buffer: Uint8Array)` overload for upload use case
- `src/types/index.ts` — add `ragEnabled?: boolean` and `model?: string` to `ChatRequest`; add `selectedModel?: string` to `UserPreferences`; add `dualContent` fields to `Message` type for split-screen storage
- `src/components/layout/navbar.tsx` — add "Metrics" nav link

### New Files

- `src/components/chat/document-upload.tsx` — drag-and-drop upload panel with progress
- `src/components/chat/split-response.tsx` — dual-panel response renderer
- `src/components/chat/model-selector.tsx` — free OpenRouter model dropdown
- `src/app/api/upload/route.ts` — server-side PDF ingestion endpoint (parse, chunk, embed, store)
- `src/app/api/models/route.ts` — fetches free models from OpenRouter API
- `src/app/metrics/page.tsx` — benchmark/metrics page
- `src/components/metrics/hero-counters.tsx` — animated count-up stat cards
- `src/components/metrics/accuracy-chart.tsx` — bar chart: accuracy by topic category
- `src/components/metrics/response-time-chart.tsx` — line chart: RAG vs Non-RAG response times
- `src/components/metrics/citation-chart.tsx` — citation coverage visualization
- `src/components/metrics/details-table.tsx` — scrollable per-question results table
- `src/components/metrics/metrics-container.tsx` — tabbed layout: Overview, Details, Export
- `src/lib/benchmark.ts` — benchmark runner: sends sample questions to both paths, collects metrics
- `src/data/sample-questions.ts` — 100 sample gastric cancer questions with expected answers

### Also Modified

- `src/components/home/features-grid.tsx` — replace generic "View Model" bars and "Experience Cue" chart filler with unique contextual mini-previews per card:
  - **Chat card**: mini chat bubble with AI avatar, citation pills `[1] [2]`, and source badges (NCCN, ESMO)
  - **Compare card**: mini 3-column comparison table (NCCN vs ESMO vs JGCA) with agreement indicator
  - **Pathways card**: mini flowchart nodes (Dx → Stage → Surgery/Chemo → Follow-up) with connecting lines
  - **Dashboard card**: mini stat counters (Questions, Topics, Citations) with colored numbers

### Unchanged

- Home page structure (hero, sources-showcase, role-selector-cta) — untouched
- Compare page, Pathways page, Dashboard page — untouched
- Existing design system (colors, fonts, animations) — extended, not replaced
- ChromaDB integration, existing RAG pipeline — preserved

## Detailed Design

### 1. Chat Page — Split Screen with Upload

#### Top Bar Additions

```
[Model: ▼ llama-3.1-8b:free] [Role: ▼ Doctor] [Mode: ▼ Clinical] [RAG: ON ◉] [📎 Upload] [📄 Export]
```

- **Model Selector**: Dropdown fetched from `/api/models`. Shows only `:free` models. Persisted in localStorage via existing preferences store.
- **RAG Toggle**: Prominent toggle switch. ON = split view, OFF = single column non-RAG.
- **Upload Button**: Opens/closes the collapsible upload panel.

#### Document Upload Panel

- Position: slides down from below the top bar, pushes chat content down
- Drag-and-drop zone with dashed animated border (GSAP pulse)
- Accept: `.pdf` files only, max 20MB (validated client-side and server-side)
- On file drop:
  1. POST to `/api/upload` with FormData
  2. Server responds with SSE stream of progress events:
     - `{ stage: "parsing", progress: 20 }`
     - `{ stage: "chunking", progress: 40, chunks: 24 }`
     - `{ stage: "embedding", progress: 70 }`
     - `{ stage: "storing", progress: 90 }`
     - `{ stage: "complete", progress: 100, documentId: "..." }`
  3. UI shows animated progress bar with stage labels
  4. On complete: success animation, panel auto-collapses after 2s
- File list: shows previously uploaded docs with status badges
- Error handling: red badge with retry button on failure

#### `/api/upload/route.ts` Implementation

```typescript
// POST handler:
// 1. Receive PDF via FormData
// 2. Parse with unpdf (reuse existing pdf-parser.ts)
// 3. Chunk with chunker.ts (750 tokens, 100 overlap)
// 4. Embed with Gemini (reuse embedTexts from gemini.ts)
// 5. Store in ChromaDB (reuse addDocuments from chroma.ts)
// 6. Stream progress events via SSE
// Source metadata: { source: filename, organization: "User Upload" }
```

#### Split Response View

When RAG toggle is ON and user sends a message:

1. Chat input sends message to both endpoints in parallel using two `AbortController` instances:
   - `/api/chat` with `{ ragEnabled: true, model: selectedModel }` → left panel
   - `/api/chat` with `{ ragEnabled: false, model: selectedModel }` → right panel
2. Both panels stream simultaneously. Sending a new message or toggling RAG mode aborts in-progress streams via `AbortController.abort()`.
3. Layout:
   - Left panel: cyan border/accent, header "RAG ON", shows citations at bottom
   - Right panel: violet border/accent, header "RAG OFF", shows "No citations" badge
4. Each panel has its own copy/feedback buttons
5. Responsive: on mobile (<768px), stack vertically with tabs instead of side-by-side

When RAG toggle is OFF:
- Single column, full width, violet accent
- Only calls `/api/chat` with `{ ragEnabled: false }`

#### `/api/chat/route.ts` Changes

Add parameters:
- `ragEnabled: boolean` — if false, skip ChromaDB retrieval and web search, call LLM directly with no context
- `model: string` — pass to `streamChat()` instead of using env default

Non-RAG path — new `directQuery()` function in `rag.ts`:
- Separate function (not a flag on `ragQuery`) since the logic is fundamentally different
- Skips embedding, ChromaDB, web search, and reranking entirely
- Calls `streamChat(SYSTEM_PROMPT_NO_RAG, userMessage, "", history)` with empty context
- No citations returned
- New system prompt variant: instructs LLM to answer from general knowledge, acknowledge limitations

#### Conversation History with Split Screen

When RAG is ON, each AI turn stores both responses:
- `Message.content` = RAG response (primary)
- `Message.nonRagContent` = Non-RAG response (secondary)
- `Message.ragCitations` = citations from RAG response
- Only `content` (RAG) is used for conversation history sent to subsequent API calls
- When RAG is OFF, only `content` is populated (with the non-RAG response)

### 2. Metrics Page (`/metrics`)

#### Hero Counters Section

4 stat cards in a row with GSAP animated count-up on scroll:

| Card | Value | Color | Description |
|------|-------|-------|-------------|
| RAG Accuracy | e.g. 94.2% | Cyan | % of sample questions answered correctly with RAG |
| Non-RAG Accuracy | e.g. 61.8% | Violet | % without RAG |
| Avg Response Time | e.g. 1.2s vs 0.8s | Green | Side-by-side RAG vs Non-RAG |
| Citation Coverage | e.g. 87.5% | Amber | % of RAG claims with citations |

#### Tabbed Content

**Overview Tab (Charts):**
- **Accuracy Bar Chart** (Recharts): grouped bars (RAG vs Non-RAG) per topic category (Staging, Chemotherapy, Surgery, Biomarkers, Immunotherapy, etc.)
- **Response Time Line Chart**: X-axis = question index, Y-axis = seconds, two lines (RAG cyan, Non-RAG violet)
- **Citation Coverage Donut**: percentage ring showing cited vs uncited claims
- All charts use existing design tokens (cyan/violet/glass backgrounds)

**Details Tab (Table):**
- Columns: #, Question, Topic, RAG Correct, Non-RAG Correct, RAG Time, Non-RAG Time, Citations
- Color-coded rows: green (both correct), cyan (RAG only), red (both wrong)
- Sortable columns, filterable by topic dropdown
- Paginated or virtual scroll for 100 rows

**Export Tab:**
- "Download PDF Report" button using existing @react-pdf/renderer
- Report includes: summary stats, charts as static images, question table

#### Benchmark Data Source

`src/data/sample-questions.ts` — hardcoded array of 100 gastric cancer questions derived from NCCN/ESMO/JGCA guideline content already seeded in ChromaDB:
```typescript
interface SampleQuestion {
  id: number
  question: string
  topic: "staging" | "chemotherapy" | "surgery" | "biomarkers" | "immunotherapy" | "epidemiology" | "radiation" | "endoscopy" | "hereditary"
  keyPhrases: string[] // array of key phrases that should appear in a correct answer
  difficulty: "easy" | "medium" | "hard"
}
```

**Accuracy scoring:** A response is scored correct if it contains at least 70% of the `keyPhrases` (case-insensitive substring match). This threshold balances strictness with natural language variation.

`src/lib/benchmark.ts` — benchmark runner:
- Takes array of questions, selected model
- For each question: calls both RAG and non-RAG endpoints
- Concurrency limit: 2 requests at a time with 500ms delay between batches
- Retry on 429 (rate limit) with exponential backoff (1s, 2s, 4s)
- Measures response time for each
- Scores accuracy using keyPhrases matching
- Counts citations in RAG responses (regex: `/\[\d+\]/g`)
- Returns `BenchmarkResult[]` for the metrics page to display
- Supports resume: stores partial results in localStorage, skips completed questions on restart

The metrics page can either:
- Run benchmarks live (with progress indicator — "Running question 14/100...")
- Display pre-computed results from localStorage (cached from last run)

#### Navigation

Add "Metrics" link to navbar between "Dashboard" and existing items.

### 3. Multi-LLM Selector

#### `/api/models/route.ts`

```typescript
// GET handler:
// 1. Fetch https://openrouter.ai/api/v1/models
// 2. Filter to models where id ends with ":free"
// 3. Return sorted list: { id, name, context_length }
// 4. Cache in memory for 1 hour (avoid rate limits)
// 5. On fetch failure: return hardcoded fallback list
```

**Fallback models** (if OpenRouter API is unreachable):
- `arcee-ai/trinity-large-preview:free`
- `meta-llama/llama-3.1-8b-instruct:free`
- `mistralai/mistral-7b-instruct:free`
- `google/gemma-2-9b-it:free`
- `qwen/qwen-2.5-7b-instruct:free`

#### `model-selector.tsx`

- Dropdown with model display names
- Fetches from `/api/models` on mount; shows "Loading..." skeleton during fetch
- Shows context length as subtitle
- Selected model stored in preferences (localStorage)
- Passed to chat API on every request
- If fetch fails, shows fallback models with a subtle warning badge

### 4. Non-RAG System Prompt

New prompt in `src/lib/prompts.ts`:

```
You are GastroGuide AI answering from general medical knowledge only.
You do NOT have access to any clinical guideline documents.
Answer based on your training data. Be transparent about uncertainty.
Do NOT fabricate citations. If unsure, say so clearly.
```

This contrasts with the RAG prompt which demands citations from provided context.

## Data Flow

```
User types question
        │
        ├─── RAG ON? ──→ /api/chat (ragEnabled: true, model: X)
        │                    │
        │                    ├─ Embed query (Gemini)
        │                    ├─ Search ChromaDB (top 8)
        │                    ├─ Rerank chunks (LLM)
        │                    ├─ Stream response with citations
        │                    └─→ Left Panel (cyan)
        │
        └─── Always ──→ /api/chat (ragEnabled: false, model: X)
                            │
                            ├─ Direct LLM call (no context)
                            ├─ Stream response
                            └─→ Right Panel (violet) or Single Panel
```

## Styling

- Extends existing design system (no new fonts, no new color palette)
- Split panels: glass-morphism cards with colored top borders
- Upload zone: dashed border with animated gradient on hover
- Metric cards: same card style as dashboard stats
- Charts: Recharts with cyan/violet/amber from design tokens
- All animations: GSAP scroll triggers (consistent with existing pages)

## Testing

- Unit tests for benchmark scoring logic
- Unit tests for upload parsing pipeline
- Component tests for model selector, upload panel
- Existing tests remain unchanged
