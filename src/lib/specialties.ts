import type { Specialty } from '@/types';

export interface SpecialtySourceOption {
  label: string;
  value: string;
}

interface SpecialtyConfig {
  value: Specialty;
  label: string;
  assistantName: string;
  webSearchPrefix: string;
  compareTopics: string[];
  compareSources: SpecialtySourceOption[];
}

export const SPECIALTY_OPTIONS: Array<{ label: string; value: Specialty }> = [
  { label: 'General Medical (NICE)', value: 'general' },
  { label: 'Gastric Oncology', value: 'gastric' },
];

const SPECIALTY_CONFIGS: Record<Specialty, SpecialtyConfig> = {
  gastric: {
    value: 'gastric',
    label: 'Gastric Oncology',
    assistantName: 'MediGuide AI',
    webSearchPrefix: 'gastric cancer',
    compareTopics: [
      'staging',
      'surgery',
      'perioperative chemotherapy',
      'HER2 testing',
      'immunotherapy',
      'surveillance',
      'metastatic disease',
    ],
    compareSources: [
      { label: 'NCCN Guidelines', value: 'NCCN Gastric Cancer Guidelines' },
      { label: 'ESMO Guidelines', value: 'ESMO Gastric Cancer Guidelines' },
      { label: 'Japanese Gastric Cancer Treatment Guidelines', value: 'Japanese Gastric Cancer Treatment Guidelines' },
      { label: 'WHO/IARC Publications', value: 'WHO Classification of Tumours: Digestive System' },
      { label: 'AJCC/TNM Staging Manual', value: 'AJCC Cancer Staging Manual, 8th Edition' },
    ],
  },
  general: {
    value: 'general',
    label: 'General Medical',
    assistantName: 'MediGuide AI',
    webSearchPrefix: 'NICE guideline',
    compareTopics: [
      'patient monitoring',
      'perioperative safety',
      'intensive care sedation',
      'device adoption',
      'clinical workflow',
      'risk mitigation',
    ],
    compareSources: [
      { label: 'NICE HTG292: Depth of Anaesthesia Monitors', value: 'NICE HTG292 Depth of Anaesthesia Monitors' },
      { label: 'NICE HTG428: HumiGard Hypothermia Prevention', value: 'NICE HTG428 HumiGard Hypothermia Prevention' },
      { label: 'NICE HTG607: Sedaconda ACD-S ICU Sedation', value: 'NICE HTG607 Sedaconda ACD-S ICU Sedation' },
    ],
  },
};

export function normalizeSpecialty(value?: string | null): Specialty {
  return value === 'gastric' ? 'gastric' : 'general';
}

export function getSpecialtyConfig(specialty?: string | null): SpecialtyConfig {
  const normalized = normalizeSpecialty(specialty);
  return SPECIALTY_CONFIGS[normalized];
}

export function getSpecialtyLabel(specialty?: string | null): string {
  return getSpecialtyConfig(specialty).label;
}

export function getAllCompareSources(): SpecialtySourceOption[] {
  const seen = new Set<string>();
  const merged: SpecialtySourceOption[] = [];

  for (const config of Object.values(SPECIALTY_CONFIGS)) {
    for (const source of config.compareSources) {
      if (seen.has(source.value)) continue;
      seen.add(source.value);
      merged.push(source);
    }
  }

  return merged;
}

export function getAllCompareTopics(): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const config of Object.values(SPECIALTY_CONFIGS)) {
    for (const topic of config.compareTopics) {
      if (seen.has(topic)) continue;
      seen.add(topic);
      merged.push(topic);
    }
  }

  return merged;
}
