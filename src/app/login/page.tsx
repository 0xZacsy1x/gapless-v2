import { redirect } from 'next/navigation';
import { z } from 'zod';
import { auth } from '@/auth';
import { LoginButton } from './LoginButton';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const parsed = z.string().refine((value) =>
    (value.startsWith('/app/checkout?assessmentId=') &&
      z.uuid().safeParse(value.slice('/app/checkout?assessmentId='.length)).success) ||
    (value.startsWith('/results/') && z.uuid().safeParse(value.slice('/results/'.length)).success)
  ).safeParse((await searchParams).callbackUrl);
  const callbackUrl = parsed.success ? parsed.data : '/results';
  if ((await auth())?.user?.id) redirect(callbackUrl);

  return (
    <main className="min-h-screen bg-[#FAFAFA] px-4 flex items-center justify-center">
      <section className="w-full max-w-sm border border-[#E4E4E7] bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold text-[#09090B]">Masuk ke Gapless</h1>
        <p className="mt-3 text-sm text-[#52525B]">
          {callbackUrl.startsWith('/app/checkout?assessmentId=')
            ? 'Masuk untuk melanjutkan ke checkout laporan Skill Gap.'
            : 'Masuk untuk melihat hasil asesmen lengkapmu.'}
        </p>
        <LoginButton callbackUrl={callbackUrl} />
      </section>
    </main>
  );
}
