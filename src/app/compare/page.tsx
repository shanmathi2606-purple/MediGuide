import { CompareContainer } from '@/components/compare/compare-container';
import { requirePageSession } from '@/lib/auth/server';

interface ComparePageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const params = searchParams ? await searchParams : undefined;
  const query = params ? new URLSearchParams(params as Record<string, string>).toString() : '';
  await requirePageSession(query ? `/compare?${query}` : '/compare');
  return <CompareContainer initialParams={params} />;
}
