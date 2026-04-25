import { NextRequest } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { PDFDocument } from '@/components/pdf/pdf-document';
import type { Citation, Message } from '@/types';
import { requireApiSession } from '@/lib/auth/api';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { title, messages, citations }: { title: string; messages: Message[]; citations: Citation[] } =
      await request.json();

    const buffer = await renderToBuffer(
      PDFDocument({
        title: title || 'GastroGuide AI Export',
        messages: messages ?? [],
        citations: citations ?? [],
        exportDate: new Date().toLocaleString(),
      }),
    );

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="gastroguide-export-${Date.now()}.pdf"`,
      },
    });
  } catch {
    return Response.json({ error: 'PDF generation failed' }, { status: 500 });
  }
}
