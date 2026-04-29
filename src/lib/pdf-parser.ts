import { extractText } from 'unpdf';
import { readFile } from 'fs/promises';
import type { ChunkMetadata, Specialty } from '@/types';

interface ParsedDocument {
  text: string;
  metadata: ChunkMetadata;
}

interface ParseOptions {
  source: string;
  organization: string;
  specialty?: Specialty;
  publisher?: string;
  guidelineType?: string;
  publicationDate?: string;
  evidenceLevel?: string;
}

export async function extractPDFText(filePath: string): Promise<string> {
  const buffer = await readFile(filePath);
  return extractPDFTextFromBuffer(new Uint8Array(buffer));
}

export async function extractPDFTextFromBuffer(buffer: Uint8Array): Promise<string> {
  const { text } = await extractText(buffer, { mergePages: true });
  return cleanText(text);
}

export async function parsePDF(filePath: string, options: ParseOptions): Promise<ParsedDocument> {
  const text = await extractPDFText(filePath);
  return {
    text,
    metadata: {
      source: options.source,
      organization: options.organization,
      specialty: options.specialty,
      publisher: options.publisher ?? options.organization,
      guidelineType: options.guidelineType,
      page: 1,
      section: 'Full Document',
      publicationDate: options.publicationDate,
      evidenceLevel: options.evidenceLevel,
    },
  };
}

export async function parsePDFBuffer(buffer: Uint8Array, options: ParseOptions): Promise<ParsedDocument> {
  const text = await extractPDFTextFromBuffer(buffer);
  return {
    text,
    metadata: {
      source: options.source,
      organization: options.organization,
      specialty: options.specialty,
      publisher: options.publisher ?? options.organization,
      guidelineType: options.guidelineType,
      page: 1,
      section: 'Full Document',
      publicationDate: options.publicationDate,
      evidenceLevel: options.evidenceLevel,
    },
  };
}

function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/(\w)-\n(\w)/g, '$1$2')
    .replace(/\n[ \t]+/g, '\n')
    .trim();
}
