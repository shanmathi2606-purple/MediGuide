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

  const pushChunk = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    chunks.push({ id: generateId(metadata, chunkIndex), content: trimmed, metadata });
    chunkIndex++;
  };

  const splitOversizedBlock = (block: string): string[] => {
    const parts: string[] = [];
    let cursor = 0;
    while (cursor < block.length) {
      const end = Math.min(block.length, cursor + maxChars);
      const piece = block.slice(cursor, end);
      if (piece.trim()) parts.push(piece);
      if (end >= block.length) break;
      cursor = Math.max(0, end - overlapChars);
    }
    return parts;
  };

  for (const para of paragraphs) {
    if (para.length > maxChars) {
      if (currentContent.trim().length > 0) {
        pushChunk(currentContent);
        currentContent = '';
      }

      const splitBlocks = splitOversizedBlock(para);
      for (const block of splitBlocks) {
        pushChunk(block);
      }
      continue;
    }

    const combined = currentContent ? currentContent + '\n\n' + para : para;
    if (combined.length > maxChars && currentContent.length > 0) {
      pushChunk(currentContent);
      const overlapStart = Math.max(0, currentContent.length - overlapChars);
      currentContent = currentContent.slice(overlapStart) + '\n\n' + para;
    } else {
      currentContent = combined;
    }
  }

  if (currentContent.trim().length > 0) {
    pushChunk(currentContent);
  }
  return chunks;
}

function generateId(metadata: ChunkMetadata, index: number): string {
  const slug = metadata.source.toLowerCase().replace(/\s+/g, '-').slice(0, 30);
  return `${slug}-p${metadata.page}-${index}`;
}
