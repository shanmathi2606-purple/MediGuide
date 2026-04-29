import type { ChunkMetadata, Specialty } from '@/types';
import { normalizeSpecialty } from './specialties';

export interface GuidelineMetadata {
  source: string;
  organization: string;
  specialty: Specialty;
  publisher: string;
  guidelineType: string;
  publicationDate?: string;
  evidenceLevel?: string;
}

export interface MetadataManifestEntry extends Partial<GuidelineMetadata> {
  aliases?: string[];
}

export type MetadataManifest = Record<string, MetadataManifestEntry>;
type PartialMetadata = Partial<GuidelineMetadata>;
type ValidationMode = 'strict' | 'relaxed';

const KNOWN_SOURCE_PATTERNS: Record<string, GuidelineMetadata> = {
  nccn: {
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    specialty: 'gastric',
    publisher: 'NCCN',
    guidelineType: 'clinical-guideline',
  },
  esmo: {
    source: 'ESMO Gastric Cancer Guidelines',
    organization: 'ESMO',
    specialty: 'gastric',
    publisher: 'ESMO',
    guidelineType: 'clinical-guideline',
  },
  japanese: {
    source: 'Japanese Gastric Cancer Treatment Guidelines',
    organization: 'JGCA',
    specialty: 'gastric',
    publisher: 'JGCA',
    guidelineType: 'clinical-guideline',
  },
  who: {
    source: 'WHO Classification of Tumours: Digestive System',
    organization: 'WHO',
    specialty: 'gastric',
    publisher: 'WHO',
    guidelineType: 'reference-classification',
  },
  iarc: {
    source: 'WHO Classification of Tumours: Digestive System',
    organization: 'IARC',
    specialty: 'gastric',
    publisher: 'IARC',
    guidelineType: 'reference-classification',
  },
  ajcc: {
    source: 'AJCC Cancer Staging Manual, 8th Edition',
    organization: 'AJCC',
    specialty: 'gastric',
    publisher: 'AJCC',
    guidelineType: 'staging-manual',
  },
  htg292: {
    source: 'NICE HTG292 Depth of Anaesthesia Monitors',
    organization: 'NICE',
    specialty: 'general',
    publisher: 'NICE',
    guidelineType: 'health-technology-guidance',
  },
  htg428: {
    source: 'NICE HTG428 HumiGard Hypothermia Prevention',
    organization: 'NICE',
    specialty: 'general',
    publisher: 'NICE',
    guidelineType: 'health-technology-guidance',
  },
  htg607: {
    source: 'NICE HTG607 Sedaconda ACD-S ICU Sedation',
    organization: 'NICE',
    specialty: 'general',
    publisher: 'NICE',
    guidelineType: 'health-technology-guidance',
  },
  ng143: {
    source: 'NICE NG143 Fever in under 5s',
    organization: 'NICE',
    specialty: 'general',
    publisher: 'NICE',
    guidelineType: 'clinical-guideline',
  },
  nice: {
    source: 'NICE Guidance',
    organization: 'NICE',
    specialty: 'general',
    publisher: 'NICE',
    guidelineType: 'clinical-guideline',
  },
};

function normalizeText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeLookupToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .replace(/[\[\]\(\)\{\}]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function extractGuidelineCodes(value: string): string[] {
  const matches = value.match(/(?:ng|cg|qs|mtg|dg|ipg|ta|hsg|htg)\s*[-_ ]?\d{1,4}/gi) ?? [];
  return Array.from(
    new Set(
      matches.map((code) =>
        code
          .toUpperCase()
          .replace(/\s+/g, '')
          .replace(/_/g, '')
          .replace(/-/g, ''),
      ),
    ),
  );
}

function prettifyFilename(filename: string): string {
  return filename
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeGuidelineType(value: unknown): string | undefined {
  const text = normalizeText(value);
  if (!text) return undefined;
  return text.toLowerCase().replace(/\s+/g, '-');
}

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  return normalized.length === 0 || normalized === 'unknown' || normalized === 'user upload';
}

function normalizePublicationDate(value: unknown): string | undefined {
  const text = normalizeText(value);
  if (!text) return undefined;
  return text;
}

function isPublicationDateFormat(value: string): boolean {
  return /^\d{4}(-\d{2}(-\d{2})?)?$/.test(value);
}

export type MetadataManifestMatchType = 'exact' | 'case-insensitive' | 'normalized' | 'code' | 'alias' | 'none';

export interface MetadataManifestMatchResult {
  key?: string;
  entry?: MetadataManifestEntry;
  matchType: MetadataManifestMatchType;
  matchedValue?: string;
}

export function resolveMetadataManifestEntry(
  filename: string,
  manifest: MetadataManifest | undefined,
): MetadataManifestMatchResult {
  if (!manifest || Object.keys(manifest).length === 0) return { matchType: 'none' };

  if (manifest[filename]) {
    return {
      key: filename,
      entry: manifest[filename],
      matchType: 'exact',
    };
  }

  const entries = Object.entries(manifest);
  const filenameLower = filename.toLowerCase();
  const caseMatch = entries.find(([key]) => key.toLowerCase() === filenameLower);
  if (caseMatch) {
    return {
      key: caseMatch[0],
      entry: caseMatch[1],
      matchType: 'case-insensitive',
    };
  }

  const normalizedFilename = normalizeLookupToken(filename);
  const normalizedMatch = entries.find(([key]) => normalizeLookupToken(key) === normalizedFilename);
  if (normalizedMatch) {
    return {
      key: normalizedMatch[0],
      entry: normalizedMatch[1],
      matchType: 'normalized',
    };
  }

  const fileCodes = extractGuidelineCodes(filename);
  if (fileCodes.length > 0) {
    for (const [key, entry] of entries) {
      const haystack = [
        key,
        entry.source,
        entry.organization,
        entry.publisher,
        ...(entry.aliases ?? []),
      ]
        .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
        .join(' ');

      const entryCodes = extractGuidelineCodes(haystack);
      const matchedCode = fileCodes.find((code) => entryCodes.includes(code));
      if (matchedCode) {
        return {
          key,
          entry,
          matchType: 'code',
          matchedValue: matchedCode,
        };
      }
    }
  }

  for (const [key, entry] of entries) {
    for (const alias of entry.aliases ?? []) {
      const normalizedAlias = normalizeLookupToken(alias);
      if (!normalizedAlias) continue;
      if (normalizedFilename.includes(normalizedAlias) || normalizedAlias.includes(normalizedFilename)) {
        return {
          key,
          entry,
          matchType: 'alias',
          matchedValue: alias,
        };
      }
    }
    const normalizedKey = normalizeLookupToken(key);
    if (normalizedFilename.includes(normalizedKey) || normalizedKey.includes(normalizedFilename)) {
      return {
        key,
        entry,
        matchType: 'alias',
        matchedValue: key,
      };
    }
  }

  return { matchType: 'none' };
}

export function inferGuidelineMetadataFromFilename(filename: string): PartialMetadata | null {
  const lower = filename.toLowerCase();

  const niceCodeMatch = lower.match(/\b(ng|cg|qs|mtg|dg|ipg|ta|hsg|htg)\s*[-_ ]?(\d{1,4})\b/);
  if (niceCodeMatch) {
    const codePrefix = niceCodeMatch[1].toUpperCase();
    const codeDigits = niceCodeMatch[2];
    return {
      source: `NICE ${codePrefix}${codeDigits} Guidance`,
      organization: 'NICE',
      specialty: 'general',
      publisher: 'NICE',
      guidelineType: 'clinical-guideline',
    };
  }

  if (lower.includes('nice')) {
    return {
      source: 'NICE Guidance',
      organization: 'NICE',
      specialty: 'general',
      publisher: 'NICE',
      guidelineType: 'clinical-guideline',
    };
  }

  if (lower.includes('nhs')) {
    return {
      source: 'NHS Guidance',
      organization: 'NHS',
      specialty: 'general',
      publisher: 'NHS',
      guidelineType: 'clinical-guideline',
    };
  }

  if (lower.includes('who') || lower.includes('iarc')) {
    return {
      source: 'WHO/IARC Guidance',
      organization: lower.includes('iarc') ? 'IARC' : 'WHO',
      specialty: 'general',
      publisher: lower.includes('iarc') ? 'IARC' : 'WHO',
      guidelineType: 'reference-classification',
    };
  }

  for (const [pattern, metadata] of Object.entries(KNOWN_SOURCE_PATTERNS)) {
    if (lower.includes(pattern)) return { ...metadata };
  }
  return null;
}

function detectOrganization(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/\bnice\b/.test(lower) || /national institute for health and care excellence/.test(lower)) return 'NICE';
  if (/\bnccn\b/.test(lower)) return 'NCCN';
  if (/\besmo\b/.test(lower)) return 'ESMO';
  if (/\bajcc\b/.test(lower)) return 'AJCC';
  if (/\biarc\b/.test(lower)) return 'IARC';
  if (/\bwho\b/.test(lower) || /world health organization/.test(lower)) return 'WHO';
  if (/\bnhs\b/.test(lower)) return 'NHS';
  return undefined;
}

function inferGuidelineTypeFromCode(code: string | undefined): string | undefined {
  if (!code) return undefined;
  if (/^HTG\d+$/i.test(code)) return 'health-technology-guidance';
  if (/^QS\d+$/i.test(code)) return 'quality-standard';
  if (/^(NG|CG)\d+$/i.test(code)) return 'clinical-guideline';
  if (/^(DG|MTG|TA|IPG|HSG)\d+$/i.test(code)) return 'clinical-guideline';
  return undefined;
}

function extractLikelyTitle(text: string): string | undefined {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 30);

  const skip = [
    /^page\s+\d+/i,
    /^www\./i,
    /^https?:\/\//i,
    /^published:/i,
    /^last updated:/i,
    /^copyright/i,
    /^©/i,
  ];

  for (const line of lines) {
    if (line.length < 12) continue;
    if (skip.some((pattern) => pattern.test(line))) continue;
    if (!/[a-z]/i.test(line)) continue;
    return line
      .replace(/\s{2,}/g, ' ')
      .replace(/\bPublished:.*$/i, '')
      .replace(/\bLast updated:.*$/i, '')
      .trim();
  }

  return undefined;
}

export function inferGuidelineMetadataFromText(args: {
  filename: string;
  text: string;
}): PartialMetadata | null {
  const sample = `${args.filename}\n${args.text.slice(0, 3000)}`;
  const organization = detectOrganization(sample);
  const code = extractGuidelineCodes(sample)[0];
  const title = extractLikelyTitle(args.text);
  const guidelineType = inferGuidelineTypeFromCode(code);

  if (!organization && !code && !title) return null;

  let source: string | undefined;
  if (organization === 'NICE' && code) {
    if (title) {
      const titleHasCode = new RegExp(`\\b${code}\\b`, 'i').test(title);
      if (/^nice\b/i.test(title) || titleHasCode) {
        source = title;
      } else {
        source = `NICE ${code} ${title}`;
      }
    } else {
      source = `NICE ${code} Guidance`;
    }
  } else {
    source = title ?? undefined;
  }

  return {
    source,
    organization: organization ?? undefined,
    specialty: 'general',
    publisher: organization ?? undefined,
    guidelineType: guidelineType ?? undefined,
  };
}

export function validateGuidelineMetadata(metadata: PartialMetadata, mode: ValidationMode = 'strict'): string[] {
  const errors: string[] = [];
  const strict = mode === 'strict';
  const source = normalizeText(metadata.source);
  const organization = normalizeText(metadata.organization);
  const publisher = normalizeText(metadata.publisher);
  const guidelineType = normalizeText(metadata.guidelineType);

  if (!source) errors.push('source is required');
  if (!organization) errors.push('organization is required');
  if (!publisher) errors.push('publisher is required');
  if (!guidelineType) errors.push('guidelineType is required');
  if (strict && isPlaceholder(source)) errors.push('source must be explicit for internal ingestion');
  if (strict && isPlaceholder(organization)) errors.push('organization must be explicit for internal ingestion');
  if (strict && isPlaceholder(publisher)) errors.push('publisher must be explicit for internal ingestion');
  if (strict && isPlaceholder(guidelineType)) errors.push('guidelineType must be explicit for internal ingestion');
  if (!metadata.specialty) errors.push('specialty is required');

  if (metadata.publicationDate && !isPublicationDateFormat(metadata.publicationDate)) {
    errors.push('publicationDate must be YYYY or YYYY-MM or YYYY-MM-DD');
  }

  return errors;
}

export function resolveGuidelineMetadata(args: {
  filename: string;
  provided?: PartialMetadata;
  inferred?: PartialMetadata;
  fallbackSpecialty?: Specialty;
  mode?: ValidationMode;
}): { metadata?: GuidelineMetadata; errors: string[] } {
  const mode = args.mode ?? 'strict';
  const relaxed = mode === 'relaxed';
  const inferredFromFilename = inferGuidelineMetadataFromFilename(args.filename) ?? {};
  const inferred = args.inferred ?? {};
  const provided = args.provided ?? {};

  const sourceFromProvided = normalizeText(provided.source);
  const sourceFromInferred = normalizeText(inferred.source);
  const sourceFromFilename = normalizeText(inferredFromFilename.source);
  const organizationFromProvided = normalizeText(provided.organization);
  const organizationFromInferred = normalizeText(inferred.organization);
  const organizationFromFilename = normalizeText(inferredFromFilename.organization);
  const publisherFromProvided = normalizeText(provided.publisher);
  const publisherFromInferred = normalizeText(inferred.publisher);
  const publisherFromFilename = normalizeText(inferredFromFilename.publisher);
  const guidelineTypeFromProvided = normalizeGuidelineType(provided.guidelineType);
  const guidelineTypeFromInferred = normalizeGuidelineType(inferred.guidelineType);
  const guidelineTypeFromFilename = normalizeGuidelineType(inferredFromFilename.guidelineType);

  const metadata: PartialMetadata = {
    source:
      (sourceFromProvided && !isPlaceholder(sourceFromProvided) ? sourceFromProvided : undefined) ??
      sourceFromInferred ??
      sourceFromFilename ??
      (relaxed ? prettifyFilename(args.filename) : args.filename.replace(/\.pdf$/i, '')),
    organization:
      (organizationFromProvided && !isPlaceholder(organizationFromProvided) ? organizationFromProvided : undefined) ??
      organizationFromInferred ??
      organizationFromFilename ??
      (relaxed ? 'unknown' : undefined),
    specialty: normalizeSpecialty(
      normalizeText(provided.specialty) ??
        normalizeText(inferred.specialty) ??
        normalizeText(inferredFromFilename.specialty) ??
        args.fallbackSpecialty ??
        'general',
    ),
    publisher:
      (publisherFromProvided && !isPlaceholder(publisherFromProvided) ? publisherFromProvided : undefined) ??
      publisherFromInferred ??
      publisherFromFilename ??
      (relaxed ? 'unknown' : undefined),
    guidelineType:
      (guidelineTypeFromProvided && !isPlaceholder(guidelineTypeFromProvided) ? guidelineTypeFromProvided : undefined) ??
      guidelineTypeFromInferred ??
      guidelineTypeFromFilename ??
      (relaxed ? 'unknown' : undefined),
    publicationDate:
      normalizePublicationDate(provided.publicationDate) ??
      normalizePublicationDate(inferred.publicationDate) ??
      normalizePublicationDate(inferredFromFilename.publicationDate),
    evidenceLevel:
      normalizeText(provided.evidenceLevel) ??
      normalizeText(inferred.evidenceLevel) ??
      normalizeText(inferredFromFilename.evidenceLevel),
  };

  if (relaxed && metadata.publicationDate && !isPublicationDateFormat(metadata.publicationDate)) {
    metadata.publicationDate = undefined;
  }

  const errors = validateGuidelineMetadata(metadata, mode);
  if (errors.length > 0) return { errors };

  return {
    metadata: metadata as GuidelineMetadata,
    errors: [],
  };
}

export function toChunkMetadata(
  metadata: GuidelineMetadata,
): Pick<ChunkMetadata, 'source' | 'organization' | 'specialty' | 'publisher' | 'guidelineType' | 'publicationDate' | 'evidenceLevel'> {
  return {
    source: metadata.source,
    organization: metadata.organization,
    specialty: metadata.specialty,
    publisher: metadata.publisher,
    guidelineType: metadata.guidelineType,
    publicationDate: metadata.publicationDate,
    evidenceLevel: metadata.evidenceLevel,
  };
}
