import { NextRequest } from 'next/server';
import { ragQuery, directQuery } from '@/lib/rag';
import type { ChatRequest, StreamChunk } from '@/types';
import { requireApiSession } from '@/lib/auth/api';
import { normalizeSpecialty } from '@/lib/specialties';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const body: ChatRequest = await request.json();
    const { message, role, mode, conversationHistory = [], ragEnabled = true, model } = body;
    const specialty = normalizeSpecialty(body.specialty);
    if (!message?.trim()) return Response.json({ error: 'Message is required' }, { status: 400 });

    const { stream, citations } = ragEnabled !== false
      ? await ragQuery(message, role, mode, conversationHistory, specialty, undefined, model)
      : await directQuery(message, role, mode, conversationHistory, specialty, model);
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        let emittedText = false;
        try {
          for await (const text of stream) {
            if (text.trim().length > 0) emittedText = true;
            const chunk: StreamChunk = { type: 'text', content: text };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
          }
          if (!emittedText) {
            const fallbackText =
              ragEnabled !== false
                ? 'RAG mode could not generate a grounded response for this query. Refine the prompt, switch sources/specialty, choose another model, or disable RAG for a general response.'
                : 'The selected model returned no visible output. Please retry or select a different model.';
            const fallbackChunk: StreamChunk = { type: 'text', content: fallbackText };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(fallbackChunk)}\n\n`));
          }
          const citationChunk: StreamChunk = { type: 'citations', citations };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(citationChunk)}\n\n`));
          const doneChunk: StreamChunk = { type: 'done' };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(doneChunk)}\n\n`));
        } catch (err) {
          console.error('Chat streaming failed:', err);
          const errorChunk: StreamChunk = { type: 'error', error: err instanceof Error ? err.message : 'Unknown error' };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(errorChunk)}\n\n`));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
    });
  } catch (err) {
    console.error('Chat request failed:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to process your question. Please try again.' },
      { status: 500 },
    );
  }
}
