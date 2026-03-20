import { describe, it, expect } from 'vitest';
import { chunkDocument } from '@/lib/chunker';
import type { ChunkMetadata } from '@/types';

const baseMeta: ChunkMetadata = { source: 'NCCN Guidelines', organization: 'NCCN', page: 1, section: 'General' };

describe('chunkDocument', () => {
  it('returns full text as single chunk when under max size', () => {
    const text = 'Short paragraph about gastric cancer.';
    const chunks = chunkDocument(text, baseMeta);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toBe(text);
    expect(chunks[0].metadata.source).toBe('NCCN Guidelines');
  });
  it('splits long text at paragraph boundaries', () => {
    const paragraphs = Array(20).fill('This is a paragraph about treatment options for gastric cancer. It discusses various approaches including surgery and chemotherapy.').join('\n\n');
    const chunks = chunkDocument(paragraphs, baseMeta, { maxTokens: 100, overlapTokens: 20 });
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((chunk) => { expect(chunk.content.length).toBeGreaterThan(0); });
  });
  it('preserves metadata on all chunks', () => {
    const text = Array(20).fill('Long content about staging systems.').join('\n\n');
    const chunks = chunkDocument(text, baseMeta, { maxTokens: 50, overlapTokens: 10 });
    chunks.forEach((chunk) => {
      expect(chunk.metadata.source).toBe('NCCN Guidelines');
      expect(chunk.metadata.organization).toBe('NCCN');
    });
  });
  it('generates unique IDs for each chunk', () => {
    const text = Array(10).fill('Content here.').join('\n\n');
    const chunks = chunkDocument(text, baseMeta, { maxTokens: 30, overlapTokens: 5 });
    const ids = chunks.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
