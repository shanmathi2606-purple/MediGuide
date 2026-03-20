import taxonomyData from '../../data/taxonomy.json';

const STAGE_PATTERN = /stage\s+(i{1,3}v?|[1-4])/i;

export function extractTopics(text: string): string[] {
  const lower = text.toLowerCase();
  const matched: string[] = [];
  for (const topic of taxonomyData.topics) {
    if (lower.includes(topic.toLowerCase())) {
      matched.push(topic);
    }
  }
  if (STAGE_PATTERN.test(text) && !matched.includes('staging')) {
    matched.push('staging');
  }
  return [...new Set(matched)];
}
