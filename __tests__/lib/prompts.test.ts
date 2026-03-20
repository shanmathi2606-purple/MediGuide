import { describe, it, expect } from 'vitest';
import { buildSystemPrompt, buildCitationContext } from '@/lib/prompts';
import type { RankedChunk } from '@/types';

describe('buildSystemPrompt', () => {
  it('includes audience level and mode', () => {
    const prompt = buildSystemPrompt('doctor', 'clinical');
    expect(prompt).toContain('Audience level: Doctor');
    expect(prompt).toContain('Mode: Clinical');
  });
  it('includes patient-friendly instructions for patient role', () => {
    const prompt = buildSystemPrompt('patient', 'simplified');
    expect(prompt).toContain('Audience level: Patient');
    expect(prompt).toContain('Mode: Simplified');
    expect(prompt).toContain('plain language');
  });
  it('includes citation instruction', () => {
    const prompt = buildSystemPrompt('doctor', 'clinical');
    expect(prompt).toContain('[1]');
  });
});

describe('buildCitationContext', () => {
  it('formats chunks with numbered source tags', () => {
    const chunks: RankedChunk[] = [
      { id: '1', content: 'Gastrectomy is recommended.', metadata: { source: 'NCCN', organization: 'NCCN', page: 5, section: 'Surgery' }, score: 9 },
      { id: '2', content: 'Adjuvant chemo improves survival.', metadata: { source: 'ESMO', organization: 'ESMO', page: 12, section: 'Chemotherapy' }, score: 8 },
    ];
    const context = buildCitationContext(chunks);
    expect(context).toContain('[1]');
    expect(context).toContain('NCCN');
    expect(context).toContain('[2]');
    expect(context).toContain('Adjuvant chemo');
  });
});
