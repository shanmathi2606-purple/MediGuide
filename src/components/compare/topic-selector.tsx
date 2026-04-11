'use client';

const TOPICS = [
  'staging',
  'surgery',
  'perioperative chemotherapy',
  'HER2 testing',
  'immunotherapy',
  'surveillance',
  'metastatic disease',
];

function formatTopicLabel(topic: string) {
  return topic
    .split(' ')
    .map((word) => {
      if (word.toUpperCase() === word) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

interface TopicSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

export function TopicSelector({ value, onChange }: TopicSelectorProps) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.25em] text-[var(--fg-secondary)]">Topic</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="ui-control w-full px-4 py-3 text-sm"
      >
        {TOPICS.map((topic) => (
          <option key={topic} value={topic}>
            {formatTopicLabel(topic)}
          </option>
        ))}
      </select>
    </label>
  );
}
