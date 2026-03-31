import { CompareContainer } from '@/components/compare/compare-container';

interface ComparePageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const params = searchParams ? await searchParams : undefined;
  return <CompareContainer initialParams={params} />;
}
