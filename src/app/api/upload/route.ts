import { NextRequest } from 'next/server';
import { parsePDFBuffer } from '@/lib/pdf-parser';
import { chunkDocument } from '@/lib/chunker';
import { embedTexts } from '@/lib/gemini';
import { addDocuments } from '@/lib/chroma';
import { requireApiSession } from '@/lib/auth/api';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      function sendProgress(stage: string, progress: number, extra?: Record<string, unknown>) {
        const event = JSON.stringify({ stage, progress, ...extra });
        controller.enqueue(encoder.encode(`data: ${event}\n\n`));
      }

      try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file || !file.name.endsWith('.pdf')) {
          sendProgress('error', 0, { error: 'Please upload a PDF file.' });
          controller.close();
          return;
        }

        if (file.size > MAX_FILE_SIZE) {
          sendProgress('error', 0, { error: 'File exceeds 20MB limit.' });
          controller.close();
          return;
        }

        // Stage 1: Parse PDF
        sendProgress('parsing', 20);
        const buffer = new Uint8Array(await file.arrayBuffer());
        const parsed = await parsePDFBuffer(buffer, {
          source: file.name.replace('.pdf', ''),
          organization: 'User Upload',
        });

        if (!parsed.text.trim()) {
          sendProgress('error', 20, { error: 'Could not extract text from PDF.' });
          controller.close();
          return;
        }

        // Stage 2: Chunk
        sendProgress('chunking', 40);
        const chunks = chunkDocument(parsed.text, parsed.metadata);
        sendProgress('chunking', 45, { chunks: chunks.length });

        // Stage 3: Embed
        sendProgress('embedding', 50);
        const embeddings = await embedTexts(chunks.map((c) => c.content));
        sendProgress('embedding', 80);

        // Stage 4: Store in ChromaDB
        sendProgress('storing', 85);
        await addDocuments(chunks, embeddings);
        sendProgress('storing', 95);

        // Done
        const documentId = `upload-${Date.now()}`;
        sendProgress('complete', 100, { documentId, chunks: chunks.length });
      } catch (err) {
        console.error('Upload failed:', err);
        const msg = err instanceof Error ? err.message : 'Upload processing failed.';
        sendProgress('error', 0, { error: msg });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
