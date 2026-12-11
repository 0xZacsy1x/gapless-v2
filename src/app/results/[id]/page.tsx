import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { readAnonymousSessionId } from '@/lib/anonymous-session';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ResultPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const parsedId = z.uuid().safeParse((await params).id);
  if (!parsedId.success) notFound();

  const session = await auth();
  const result = await db.query.assessmentResults.findFirst({
    where: eq(assessmentResults.id, parsedId.data),
    columns: { id: true, userId: true, anonymousSessionId: true, dominantTrait: true },
  });
  if (!result) notFound();

  if (session?.user?.id && result.userId === session.user.id) {
    redirect(`/hasil/${result.id}`);
  }

  const anonymousSessionId = await readAnonymousSessionId();
  if (!anonymousSessionId || result.anonymousSessionId !== anonymousSessionId) notFound();

  return (
    <main className="min-h-screen bg-[#FAFAFA] px-4 py-12 flex items-center justify-center">
      <section className="w-full max-w-lg border border-[#E4E4E7] bg-white p-8 sm:p-10 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-[#09090B]">{result.dominantTrait}</h1>
        <p className="mt-4 text-[#52525B] leading-relaxed">
          Kamu cocok sebagai {result.dominantTrait}. Lihat detail lengkap untuk mengetahui karier yang paling cocok dan roadmap belajarmu.
        </p>
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(`/results/${result.id}`)}`}
          className="mt-8 inline-flex min-h-[44px] items-center justify-center bg-[#09090B] px-6 text-white font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] active:scale-[0.97]"
        >
          Lihat Hasil Lengkap
        </Link>
      </section>
    </main>
  );
}
