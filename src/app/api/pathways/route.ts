import { NextRequest } from 'next/server';
import { readFile } from 'fs/promises';
import { join } from 'path';

export async function GET(request: NextRequest) {
  try {
    const stage = request.nextUrl.searchParams.get('stage') || 'stage-i';
    const filePath = join(process.cwd(), 'data', 'pathways', `${stage}.json`);
    const data = await readFile(filePath, 'utf-8');
    return Response.json(JSON.parse(data));
  } catch { return Response.json({ error: 'Pathway data not found' }, { status: 404 }); }
}
