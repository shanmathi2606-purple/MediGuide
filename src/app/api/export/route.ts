import { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  return Response.json({ error: 'PDF export not yet implemented' }, { status: 501 });
}
