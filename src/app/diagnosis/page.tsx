import { DiagnosisClientPage } from '@/components/diagnosis/diagnosis-client-page';
import { requirePageSession } from '@/lib/auth/server';

export default async function DiagnosisPage() {
  await requirePageSession('/diagnosis');
  return <DiagnosisClientPage />;
}
