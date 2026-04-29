'use client';

import { useMemo } from 'react';
import { SearchableSelect } from './searchable-select';

function formatTopicLabel(topic: string) {
  return topic
    .split(' ')
    .map((word) => {
      if (word.toUpperCase() === word) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function stripGroupPrefix(topic: string, group: string): string {
  const matcher = new RegExp(`^${group}\\s*:\\s*`, 'i');
  return topic.replace(matcher, '').trim();
}

function classifyTopic(topic: string): string {
  const lower = topic.toLowerCase();
  if (
    lower.includes('surgery') ||
    lower.includes('chemotherapy') ||
    lower.includes('immunotherapy') ||
    lower.includes('therapy') ||
    lower.includes('treatment')
  ) return 'Treatment';
  if (
    lower.includes('diagnosis') ||
    lower.includes('pathology') ||
    lower.includes('biomarker') ||
    lower.includes('staging')
  ) return 'Diagnosis';
  if (lower.includes('surveillance') || lower.includes('follow-up') || lower.includes('follow up')) return 'Follow-up';
  if (
    lower.includes('monitoring') ||
    lower.includes('workflow') ||
    lower.includes('risk') ||
    lower.includes('safety')
  ) return 'Monitoring';
  return 'Other';
}

interface TopicSelectorProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

export function TopicSelector({ value, options, onChange }: TopicSelectorProps) {
  const grouped = useMemo(() => {
    const buckets = new Map<string, string[]>();
    for (const topic of options) {
      const group = classifyTopic(topic);
      const next = buckets.get(group) ?? [];
      next.push(topic);
      buckets.set(group, next);
    }
    return buckets;
  }, [options]);

  const groupedOptions = useMemo(
    () => [
      { label: 'No specific topic (broad comparison)', value: '' },
      ...['Treatment', 'Diagnosis', 'Follow-up', 'Monitoring', 'Other']
        .flatMap((group) =>
          (grouped.get(group) ?? [])
            .sort((a, b) => a.localeCompare(b))
            .map((topic) => ({
              label: formatTopicLabel(stripGroupPrefix(topic, group)),
              value: topic,
              group,
            })),
        ),
    ],
    [grouped],
  );

  return (
    <SearchableSelect
      label="Topic"
      value={value}
      options={groupedOptions}
      placeholder="Type to search topics..."
      noResultsLabel="No matching topics."
      onChange={onChange}
    />
  );
}
