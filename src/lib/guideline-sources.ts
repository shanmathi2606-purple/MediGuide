const SOURCE_ALIASES: Record<string, string[]> = {
  'NCCN Gastric Cancer Guidelines': ['NCCN Gastric Cancer Guidelines', 'NCCN Guidelines'],
  'NCCN Guidelines': ['NCCN Gastric Cancer Guidelines', 'NCCN Guidelines'],
  'ESMO Gastric Cancer Guidelines': ['ESMO Gastric Cancer Guidelines', 'ESMO Guidelines'],
  'ESMO Guidelines': ['ESMO Gastric Cancer Guidelines', 'ESMO Guidelines'],
  'Japanese Gastric Cancer Treatment Guidelines': ['Japanese Gastric Cancer Treatment Guidelines'],
  'WHO Classification of Tumours: Digestive System': [
    'WHO Classification of Tumours: Digestive System',
    'WHO Gastric Cancer Publications',
    'WHO/IARC Publications',
  ],
  'WHO/IARC Publications': [
    'WHO Classification of Tumours: Digestive System',
    'WHO Gastric Cancer Publications',
    'WHO/IARC Publications',
  ],
  'AJCC Cancer Staging Manual, 8th Edition': [
    'AJCC Cancer Staging Manual, 8th Edition',
    'AJCC Staging Manual',
    'AJCC/TNM Staging Manual',
  ],
  'AJCC/TNM Staging Manual': [
    'AJCC Cancer Staging Manual, 8th Edition',
    'AJCC Staging Manual',
    'AJCC/TNM Staging Manual',
  ],
  'NICE HTG292 Depth of Anaesthesia Monitors': [
    'NICE HTG292 Depth of Anaesthesia Monitors',
    '[HTG292] Depth of anaesthesia monitors â€“ Bispectral Index (BIS), E-Entropy and Narcotrend-Compact M',
    '[HTG292] Depth of anaesthesia monitors - Bispectral Index (BIS), E-Entropy and Narcotrend-Compact M',
  ],
  'NICE HTG428 HumiGard Hypothermia Prevention': [
    'NICE HTG428 HumiGard Hypothermia Prevention',
    '[HTG428] HumiGard for preventing inadvertent perioperative hypothermia',
  ],
  'NICE HTG607 Sedaconda ACD-S ICU Sedation': [
    'NICE HTG607 Sedaconda ACD-S ICU Sedation',
    '[HTG607] Sedaconda ACD-S for sedation with volatile anaesthetics in intensive care',
  ],
};

export function normalizeSourceText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function getSourceAliases(source: string): string[] {
  return SOURCE_ALIASES[source] ?? [source];
}

export function buildSourceNeedles(source: string): string[] {
  const aliases = getSourceAliases(source);
  const needles = new Set<string>();

  for (const alias of aliases) {
    const normalized = normalizeSourceText(alias);
    if (normalized.length >= 4) needles.add(normalized);

    const codeMatches = alias.toLowerCase().match(/\b(?:htg|ng)\s*\d{2,4}\b/g) ?? [];
    for (const code of codeMatches) {
      needles.add(normalizeSourceText(code));
      const digits = code.replace(/\D/g, '');
      if (digits.length >= 2) needles.add(digits);
    }
  }

  return [...needles];
}

