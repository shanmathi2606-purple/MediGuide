import { NextRequest } from 'next/server';
import { ragQuery } from '@/lib/rag';
import type { ChatRequest, StreamChunk } from '@/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { message, role, mode, conversationHistory = [] } = body;
    if (!message?.trim()) return Response.json({ error: 'Message is required' }, { status: 400 });

    const { stream, citations } = await ragQuery(message, role, mode, conversationHistory);
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const text of stream) {
            const chunk: StreamChunk = { type: 'text', content: text };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
          }
          const citationChunk: StreamChunk = { type: 'citations', citations };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(citationChunk)}\n\n`));
          const doneChunk: StreamChunk = { type: 'done' };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(doneChunk)}\n\n`));
        } catch (err) {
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
  } catch {
    return Response.json({ error: 'Failed to process your question. Please try again.' }, { status: 500 });
  }
}
