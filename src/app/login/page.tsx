import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth/auth-form';
import { getServerSession } from '@/lib/auth/server';

export default async function LoginPage() {
  const session = await getServerSession();
  if (session) redirect('/chat');

  return (
    <div className="mx-auto max-w-7xl px-4 py-16">
      <div className="mb-8 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--fg)]">Secure Access</h1>
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          Sign in to use the GastroGuide AI workspace and keep your data scoped to your account.
        </p>
      </div>
      <AuthForm />
    </div>
  );
}
