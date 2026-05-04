import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { extractPDFText } from '../src/lib/pdf-parser';
import { chunkDocument } from '../src/lib/chunker';
import { embedTexts } from '../src/lib/gemini';
import { addDocuments, getCollectionCount } from '../src/lib/chroma';
import {
  inferGuidelineMetadataFromText,
  inferGuidelineMetadataFromFilename,
  resolveGuidelineMetadata,
  resolveMetadataManifestEntry,
  toChunkMetadata,
  type MetadataManifest,
} from '../src/lib/document-metadata';

type IngestManifest = MetadataManifest;

async function main() {
  const docsDir = join(process.cwd(), 'data', 'documents');
  const manifestPath = join(docsDir, 'metadata.json');
  const strictMetadata = process.env.INGEST_STRICT_METADATA === 'true';
  console.log('Reading PDF files from data/documents/...');
  const files = (await readdir(docsDir)).filter((f) => f.endsWith('.pdf'));
  if (files.length === 0) {
    console.log('No PDF files found. Add guideline PDFs to data/documents/.');
    process.exit(1);
  }

  let manifest: IngestManifest = {};
  try {
    const raw = await readFile(manifestPath, 'utf8');
    manifest = JSON.parse(raw) as IngestManifest;
    console.log('Loaded metadata manifest from data/documents/metadata.json');
  } catch {
    // Optional manifest. Known filename patterns can still infer metadata.
  }

  console.log(`Found ${files.length} PDF files.`);

  const allChunks: Awaited<ReturnType<typeof chunkDocument>> = [];
  const invalidFiles: string[] = [];

  for (const file of files) {
    console.log(`Processing: ${file}`);
    const manifestMatch = resolveMetadataManifestEntry(file, manifest);
    if (manifestMatch.matchType !== 'none') {
      console.log(
        `  -> metadata: ${manifestMatch.matchType} match` +
          (manifestMatch.key ? ` (${manifestMatch.key})` : '') +
          (manifestMatch.matchedValue ? ` [${manifestMatch.matchedValue}]` : ''),
      );
    }

    const fullPath = join(docsDir, file);
    const text = await extractPDFText(fullPath);
    const inferredFromText = inferGuidelineMetadataFromText({ filename: file, text }) ?? undefined;

    if (manifestMatch.matchType === 'none') {
      if (inferredFromText) {
        console.log('  -> metadata: inferred from PDF text');
      } else if (inferGuidelineMetadataFromFilename(file)) {
        console.log('  -> metadata: inferred from filename pattern');
      } else {
        console.log(`  -> metadata: fallback defaults (${strictMetadata ? 'strict validation enabled' : 'relaxed mode'})`);
      }
    }

    const resolved = resolveGuidelineMetadata({
      filename: file,
      provided: manifestMatch.entry,
      inferred: inferredFromText,
      mode: strictMetadata ? 'strict' : 'relaxed',
    });

    if (!resolved.metadata) {
      invalidFiles.push(`${file}: ${resolved.errors.join(', ')}`);
      continue;
    }

    const chunks = chunkDocument(text, {
      ...toChunkMetadata(resolved.metadata),
      page: 1,
      section: 'Full Document',
    });
    console.log(`  -> ${chunks.length} chunks`);
    allChunks.push(...chunks);
  }

  if (invalidFiles.length > 0) {
    if (!strictMetadata) {
      console.warn(
        `Metadata validation failed for ${invalidFiles.length} file(s) even in relaxed mode:\n` +
          `${invalidFiles.map((line) => `- ${line}`).join('\n')}`,
      );
      process.exit(1);
    }
    throw new Error(
      `Metadata validation failed for ${invalidFiles.length} file(s).\n` +
      `${invalidFiles.map((line) => `- ${line}`).join('\n')}\n` +
      'Fix filename patterns or add explicit entries/aliases in data/documents/metadata.json.',
    );
  }

  console.log(`Total chunks: ${allChunks.length}`);
  console.log('Generating embeddings...');
  const embeddings = await embedTexts(allChunks.map((c) => c.content), { profile: 'ingest' });
  console.log('Storing in ChromaDB...');
  await addDocuments(allChunks, embeddings);
  const count = await getCollectionCount();
  console.log(`Done! ChromaDB now contains ${count} document chunks.`);
}

main().catch((err) => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});
