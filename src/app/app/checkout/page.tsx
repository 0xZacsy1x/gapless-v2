import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Check, LockKeyhole } from 'lucide-react';
import { desc, eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { hasActivePro } from '@/lib/payment_service';
import { CheckoutButton } from './CheckoutButton';

export const metadata: Metadata = {
  title: 'Upgrade ke Pro | Gapless',
  robots: { index: false, follow: false },
};

const benefits = [
  'Roadmap belajar lengkap dalam 4 fase',
  'Skor gap skill dan prioritas perbaikan',
  'Katalog kegiatan lengkap dengan filter',
  'Misi soft skill bulanan dengan umpan balik',
  'Skill Passport dengan profil publik dan badge terverifikasi',
];

export default async function CheckoutPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/login?callbackUrl=%2Fapp%2Fcheckout');
  }

  const userId = session.user.id;
  if (await hasActivePro(userId)) {
    redirect('/app/dashboard');
  }

  const [latestResult] = await db
    .select({ id: assessmentResults.id })
    .from(assessmentResults)
    .where(eq(assessmentResults.userId, userId))
    .orderBy(desc(assessmentResults.createdAt))
    .limit(1);

  const backHref = latestResult ? `/hasil/${latestResult.id}` : '/results';

  return (
    <main className="min-h-screen bg-surface-page px-4 py-8 text-ink sm:py-14">
      <div className="mx-auto w-full max-w-[480px]">
        <Link
          href={backHref}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-body underline-offset-4 hover:text-ink focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Kembali ke hasil asesmen
        </Link>

        <section className="mt-7 border border-border-hair bg-surface-panel p-6 sm:p-8">
          <div className="inline-flex items-center border border-border bg-surface-muted px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.12em] text-ink-strong">
            GAPLESS PRO
          </div>

          <h1 className="mt-5 font-showcase text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Upgrade ke Pro
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-body">
            Akses penuh ke semua fitur premium Gapless
          </p>

          <div className="mt-8 border-y border-border-hair py-6">
            <p className="font-showcase-mono text-sm tabular-nums text-ink-muted line-through">
              Rp39.000
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <strong className="font-showcase-mono text-4xl font-semibold tracking-tight tabular-nums text-brand-primary sm:text-5xl">
                Rp9.900
              </strong>
              <span className="text-sm text-ink-muted">/bulan</span>
            </div>
          </div>

          <h2 className="mt-7 text-sm font-semibold text-ink">Yang kamu dapatkan</h2>
          <ul className="mt-4 space-y-4">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-3 text-sm leading-6 text-ink-body">
                <Check aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-brand-primary" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <CheckoutButton />
            <p className="mt-3 text-center text-xs leading-5 text-ink-muted">
              Checkout belum tersedia. Tidak ada tagihan yang akan dibuat.
            </p>
          </div>

          <div className="mt-7 flex items-start gap-2 border-t border-border-hair pt-5 text-xs leading-5 text-ink-muted">
            <LockKeyhole aria-hidden="true" size={15} className="mt-0.5 shrink-0" />
            <span>Pembayaran belum terhubung ke penyedia pembayaran.</span>
          </div>
        </section>
      </div>
    </main>
  );
}
