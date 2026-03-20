import { describe, it, expect } from 'vitest';
import { extractTopics } from '@/lib/taxonomy';

describe('extractTopics', () => {
  it('extracts matching topics from a question', () => {
    const topics = extractTopics('What is the recommended chemotherapy for stage III?');
    expect(topics).toContain('chemotherapy');
    expect(topics).toContain('staging');
  });
  it('returns empty array for unrelated text', () => {
    const topics = extractTopics('Hello, how are you?');
    expect(topics).toEqual([]);
  });
  it('is case-insensitive', () => {
    const topics = extractTopics('What about SURGERY options?');
    expect(topics).toContain('surgery');
  });
  it('extracts multi-word topics', () => {
    const topics = extractTopics('Is targeted therapy effective for HER2 positive?');
    expect(topics).toContain('targeted therapy');
    expect(topics).toContain('her2');
  });
});
