import type { DocumentChunk, ChunkMetadata } from '@/types';

interface ChunkOptions { maxTokens: number; overlapTokens: number; }
const DEFAULT_OPTIONS: ChunkOptions = { maxTokens: 750, overlapTokens: 100 };

function estimateTokens(text: string): number { return Math.ceil(text.length / 4); }
function charsForTokens(tokens: number): number { return tokens * 4; }

export function chunkDocument(text: string, metadata: ChunkMetadata, options: ChunkOptions = DEFAULT_OPTIONS): DocumentChunk[] {
  const maxChars = charsForTokens(options.maxTokens);
  const overlapChars = charsForTokens(options.overlapTokens);

  if (estimateTokens(text) <= options.maxTokens) {
    return [{ id: generateId(metadata, 0), content: text.trim(), metadata }];
  }

  const paragraphs = text.split(/\n\n+/);
  const chunks: DocumentChunk[] = [];
  let currentContent = '';
  let chunkIndex = 0;

  for (const para of paragraphs) {
    const combined = currentContent ? currentContent + '\n\n' + para : para;
    if (combined.length > maxChars && currentContent.length > 0) {
      chunks.push({ id: generateId(metadata, chunkIndex), content: currentContent.trim(), metadata });
      chunkIndex++;
      const overlapStart = Math.max(0, currentContent.length - overlapChars);
      currentContent = currentContent.slice(overlapStart) + '\n\n' + para;
    } else {
      currentContent = combined;
    }
  }

  if (currentContent.trim().length > 0) {
    chunks.push({ id: generateId(metadata, chunkIndex), content: currentContent.trim(), metadata });
  }
  return chunks;
}

function generateId(metadata: ChunkMetadata, index: number): string {
  const slug = metadata.source.toLowerCase().replace(/\s+/g, '-').slice(0, 30);
  return `${slug}-p${metadata.page}-${index}`;
}
