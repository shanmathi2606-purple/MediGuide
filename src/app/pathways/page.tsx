import { PathwaysClientPage } from '@/components/pathways/pathways-client-page';
import { requirePageSession } from '@/lib/auth/server';
import { normalizeSpecialty } from '@/lib/specialties';

const STAGES = ['stage-i', 'stage-ii', 'stage-iii', 'stage-iv'] as const;

interface PathwaysPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getStageParam(value: string | string[] | undefined): (typeof STAGES)[number] | null {
  const param = Array.isArray(value) ? value[0] : value;
  return param && STAGES.includes(param as (typeof STAGES)[number])
    ? (param as (typeof STAGES)[number])
    : null;
}

function getTextParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function inferStageFromTopic(topic?: string): (typeof STAGES)[number] | null {
  const lower = topic?.toLowerCase();
  if (!lower) return null;
  if (lower.includes('metastatic') || lower.includes('stage iv') || lower.includes('stage 4')) return 'stage-iv';
  if (lower.includes('stage iii') || lower.includes('stage 3')) return 'stage-iii';
  if (lower.includes('stage ii') || lower.includes('stage 2')) return 'stage-ii';
  if (lower.includes('stage i') || lower.includes('stage 1')) return 'stage-i';
  return null;
}

export default async function PathwaysPage({ searchParams }: PathwaysPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const query = params ? new URLSearchParams(params as Record<string, string>).toString() : '';
  await requirePageSession(query ? `/pathways?${query}` : '/pathways');
  const topic = getTextParam(params?.topic);
  const strategy = getTextParam(params?.strategy);
  const specialty = normalizeSpecialty(getTextParam(params?.specialty));
  const initialStage = getStageParam(params?.stage) ?? inferStageFromTopic(topic) ?? 'stage-i';
  return (
    <PathwaysClientPage
      initialStage={initialStage}
      decisionTopic={topic}
      decisionStrategy={strategy}
      initialSpecialty={specialty}
    />
  );
}
