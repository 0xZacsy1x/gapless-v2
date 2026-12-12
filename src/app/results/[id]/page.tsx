import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { readAnonymousSessionId } from '@/lib/anonymous-session';
import { TRAIT_META, type Trait } from '@/data/gaplessData';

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
    <main className="min-h-screen bg-surface-page px-4 py-12 flex items-center justify-center">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-surface-panel p-8 sm:p-10 text-center">
        <h1 className="font-showcase text-[32px] font-extrabold tracking-tight text-ink">{result.dominantTrait}</h1>
        <p className="mt-4 text-sm leading-6 text-ink-body">
          {TRAIT_META[result.dominantTrait as Trait]?.description || 'Lihat ringkasan hasil asesmenmu setelah masuk.'}
        </p>
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(`/results/${result.id}`)}`}
          className="mt-8 inline-flex min-h-11 items-center justify-center rounded-[14px] bg-blue px-6 py-3 font-showcase text-[17px] font-bold text-white hover:bg-blue-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue motion-safe:active:scale-[0.97]"
        >
          Lihat Hasil Lengkap
        </Link>
      </section>
    </main>
  );
}
