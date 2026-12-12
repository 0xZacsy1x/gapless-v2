import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import {
  hasDevPreviewAccess,
  isDevCheckoutPreviewEnabled,
} from '@/lib/dev-checkout-preview';
import { getOrCreateReportContent } from '@/lib/report_generator';
import { DevPreviewBanner } from '@/components/DevPreviewBanner';
import { ReportDocumentClient } from '@/app/report/[assessmentId]/ReportDocumentClient';

export const metadata: Metadata = {
  title: 'Pratinjau Simulasi Laporan Skill Gap | Gapless',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function DevReportPreviewPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  if (!isDevCheckoutPreviewEnabled()) {
    notFound();
  }

  const parsedId = z.uuid().safeParse((await params).assessmentId);
  if (!parsedId.success) {
    notFound();
  }
  const assessmentId = parsedId.data;

  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/dev/report/${assessmentId}`)}`);
  }

  const assessment = await db.query.assessmentResults.findFirst({
    where: and(
      eq(assessmentResults.id, assessmentId),
      eq(assessmentResults.userId, session.user.id)
    ),
  });

  if (!assessment) {
    notFound();
  }

  const hasPreview = await hasDevPreviewAccess(session.user.id, assessment.id, 'skill_gap_report');
  if (!hasPreview) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface-page p-4">
        <section className="w-full max-w-md border border-border-hair bg-surface-panel p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border-hair bg-surface-muted text-ink-muted">
            <LockKeyhole aria-hidden="true" size={22} />
          </div>
          <h1 className="font-showcase text-xl font-bold text-ink">Pratinjau Simulasi Belum Aktif</h1>
          <p className="mt-2 text-sm leading-6 text-ink-body">
            Aktifkan simulasi checkout untuk Laporan Skill Gap Mendalam pada hasil asesmen ini terlebih dahulu.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href={`/app/checkout?assessmentId=${assessmentId}&product=skill_gap_report`}
              className="btn-primary btn-press inline-flex min-h-11 items-center justify-center text-sm"
            >
              Buka Simulasi Checkout
            </Link>
            <Link
              href={`/hasil/${assessmentId}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-ink-body"
            >
              <ArrowLeft aria-hidden="true" size={16} />
              <span>Kembali ke hasil asesmen</span>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const reportData = await getOrCreateReportContent({
    assessmentId,
    userId: session.user.id,
    persist: false,
  });

  return (
    <>
      <DevPreviewBanner
        productKey="skill_gap_report"
        assessmentId={assessmentId}
      />
      <ReportDocumentClient
        report={reportData}
        assessmentId={assessmentId}
        isPreviewMode
      />
    </>
  );
}
