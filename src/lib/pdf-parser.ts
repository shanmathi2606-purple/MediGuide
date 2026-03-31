import { extractText } from 'unpdf';
import { readFile } from 'fs/promises';
import type { ChunkMetadata } from '@/types';

interface ParsedDocument {
  text: string;
  metadata: ChunkMetadata;
}

interface ParseOptions {
  source: string;
  organization: string;
  publicationDate?: string;
}

export async function parsePDF(filePath: string, options: ParseOptions): Promise<ParsedDocument> {
  const buffer = await readFile(filePath);
  // mergePages: true returns { totalPages, text: string } instead of string[]
  const { text } = await extractText(new Uint8Array(buffer), { mergePages: true });
  return {
    text: cleanText(text),
    metadata: {
      source: options.source,
      organization: options.organization,
      page: 1,
      section: 'Full Document',
      publicationDate: options.publicationDate,
    },
  };
}

export async function parsePDFBuffer(buffer: Uint8Array, options: ParseOptions): Promise<ParsedDocument> {
  const { text } = await extractText(buffer, { mergePages: true });
  return {
    text: cleanText(text),
    metadata: {
      source: options.source,
      organization: options.organization,
      page: 1,
      section: 'Full Document',
      publicationDate: options.publicationDate,
    },
  };
}

function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\s{2,}/g, ' ')
    .replace(/(\w)-\n(\w)/g, '$1$2')
    .trim();
}
