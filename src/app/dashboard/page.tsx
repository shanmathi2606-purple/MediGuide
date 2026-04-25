import { DashboardPageClient } from '@/components/dashboard/dashboard-page-client';
import { requirePageSession } from '@/lib/auth/server';

export default async function DashboardPage() {
  await requirePageSession('/dashboard');
  return <DashboardPageClient />;
}
