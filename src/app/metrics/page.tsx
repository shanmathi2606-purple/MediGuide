import { MetricsPageClient } from '@/components/metrics/metrics-page-client';
import { requirePageSession } from '@/lib/auth/server';

export default async function MetricsPage() {
  await requirePageSession('/metrics');
  return <MetricsPageClient />;
}
