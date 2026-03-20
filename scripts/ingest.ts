import { readdir } from 'fs/promises';
import { join } from 'path';
import { parsePDF } from '../src/lib/pdf-parser';
import { chunkDocument } from '../src/lib/chunker';
import { embedTexts } from '../src/lib/gemini';
import { addDocuments, getCollectionCount } from '../src/lib/chroma';

const SOURCE_MAP: Record<string, { source: string; organization: string }> = {
  nccn: { source: 'NCCN Gastric Cancer Guidelines', organization: 'NCCN' },
  esmo: { source: 'ESMO Gastric Cancer Guidelines', organization: 'ESMO' },
  japanese: { source: 'Japanese Gastric Cancer Treatment Guidelines', organization: 'JGCA' },
  who: { source: 'WHO Gastric Cancer Publications', organization: 'WHO' },
  iarc: { source: 'IARC Gastric Cancer Publications', organization: 'IARC' },
  ajcc: { source: 'AJCC Staging Manual', organization: 'AJCC' },
};

function detectSource(filename: string): { source: string; organization: string } {
  const lower = filename.toLowerCase();
  for (const [pattern, meta] of Object.entries(SOURCE_MAP)) {
    if (lower.includes(pattern)) return meta;
  }
  return { source: filename, organization: 'Unknown' };
}

async function main() {
  const docsDir = join(process.cwd(), 'data', 'documents');
  console.log('Reading PDF files from data/documents/...');
  const files = (await readdir(docsDir)).filter((f) => f.endsWith('.pdf'));
  if (files.length === 0) {
    console.log('No PDF files found. Add guideline PDFs to data/documents/.');
    process.exit(1);
  }
  console.log(`Found ${files.length} PDF files.`);

  const allChunks: Awaited<ReturnType<typeof chunkDocument>> = [];
  for (const file of files) {
    console.log(`Processing: ${file}`);
    const sourceMeta = detectSource(file);
    const parsed = await parsePDF(join(docsDir, file), sourceMeta);
    const chunks = chunkDocument(parsed.text, parsed.metadata);
    console.log(`  -> ${chunks.length} chunks`);
    allChunks.push(...chunks);
  }

  console.log(`Total chunks: ${allChunks.length}`);
  console.log('Generating embeddings...');
  const embeddings = await embedTexts(allChunks.map((c) => c.content));
  console.log('Storing in ChromaDB...');
  await addDocuments(allChunks, embeddings);
  const count = await getCollectionCount();
  console.log(`Done! ChromaDB now contains ${count} document chunks.`);
}

main().catch((err) => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});
