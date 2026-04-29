# MediGuide AI (Document-Grounded Medical RAG)

Next.js app for document-grounded medical Q&A, guideline comparison, pathways, and PDF ingestion into ChromaDB.

## Prerequisites

- Node.js 20+
- npm
- Docker Desktop (for ChromaDB)

## Environment Variables

Create `.env.local` in project root:

```env
# Embeddings (Gemini)
GOOGLE_API_KEY=your_google_api_key
GEMINI_EMBED_MODEL=gemini-embedding-001

# Chat/completion provider
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_CHAT_MODEL=openai/gpt-oss-20b:free

# Chroma
CHROMA_URL=http://localhost:8000
CHROMA_COLLECTION=medical_guidelines

# Optional embedding throttle for free-tier stability
EMBED_REQUEST_DELAY_MS=1200
GEMINI_EMBED_RPM=20
GEMINI_EMBED_BURST=1
EMBED_RETRIES=8
EMBED_RETRY_BASE_MS=5000

# Auth
AUTH_ENCRYPTION_KEY=your_32_byte_base64_or_64_char_hex_key
# AUTH_SQLITE_PATH=./data/auth/auth.db
```

If you accidentally committed or shared real keys, rotate them immediately.

## Install

```bash
npm install
```

## Run Locally

Start ChromaDB:

```bash
npm run chromadb
```

In another terminal, start Next.js:

```bash
npm run dev
```

Or run both together:

```bash
npm run go
```

## Ingest Curated PDFs (from `data/documents`)

Place PDFs under `data/documents/` and run:

```bash
npm run ingest
```

Notes:

- Ingest reads `data/documents/metadata.json` when present.
- Metadata resolution priority:
1. exact filename
2. case-insensitive/normalized filename
3. guideline code match (e.g., `NG253`, `HTG607`)
4. alias match
5. inferred/fallback defaults (relaxed mode)
- Strict mode (curated pipeline):

```bash
$env:INGEST_STRICT_METADATA="true"; npm run ingest
```

## Seed Built-in Dataset

```bash
npm run seed
```

## Retrieval Audit

```bash
npm run audit:retrieval
```

## Uploading PDFs from Chat UI (How Embedding Works)

When a user uploads a PDF in chat (`/api/upload`), the backend does:

1. parse PDF text
2. resolve metadata (provided -> inferred -> fallback)
3. chunk document
4. generate embeddings
5. store chunks + vectors in Chroma

This upload path uses the same embedding function as `npm run ingest`, so the same rate-limit behavior applies.

### Upload reliability behavior

- User upload metadata is relaxed (does not fail due to missing curated metadata).
- If embedding provider returns 429, upload fails for that request and returns an SSE `error` event.
- Chunking now force-splits oversized blocks, reducing giant chunk requests.
- Embedding calls are throttled sequentially with delay (`EMBED_REQUEST_DELAY_MS`).

If you still hit 429 frequently, increase delay and/or lower RPM:

```env
EMBED_REQUEST_DELAY_MS=2000
GEMINI_EMBED_RPM=10
```

Then restart `npm run dev`.

## Common Issues

### 1) Gemini 429 during ingest/upload

- Confirm `.env.local` key is the key you intend to use.
- Check quota/rate limits in Google AI dashboard.
- Increase `EMBED_REQUEST_DELAY_MS`.
- Retry with fewer files at once.

### 2) Chroma warnings about `DefaultEmbeddingFunction`

The app stores precomputed embeddings from Gemini. This warning can appear when creating/getting collection via client defaults; it is noisy but not usually fatal if writes/queries still succeed.

### 3) No documents found

Make sure PDFs are in `data/documents/` and filenames end with `.pdf`.

### 4) Models endpoint timeout

`/api/models` calls OpenRouter models API. Temporary network/provider timeout can happen; UI should fall back gracefully.

## Useful Scripts

- `npm run dev` - Next.js dev server
- `npm run chromadb` - run ChromaDB container
- `npm run go` - run ChromaDB + Next.js concurrently
- `npm run ingest` - ingest PDFs from `data/documents`
- `npm run seed` - seed built-in chunks
- `npm run audit:retrieval` - retrieval quality audit
- `npm run lint` - ESLint
- `npm run test` / `npm run test:run` - Vitest
