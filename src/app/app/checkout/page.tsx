import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Check, LockKeyhole } from 'lucide-react';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { isDevCheckoutPreviewEnabled } from '@/lib/dev-checkout-preview';
import { hasReportEntitlement, PRODUCTS_CONFIG, type ReportProductKey } from '@/lib/payment_service';
import { CheckoutButton } from './CheckoutButton';

export const metadata: Metadata = { title: 'Checkout Laporan | Gapless', robots: { index: false, follow: false } };

const benefits: Record<ReportProductKey, string[]> = {
  interest_analysis: ['Penjelasan lengkap hasil archetype', 'Rincian skor dan persentase tiap trait', 'Radar trait dan interpretasi pola minat'],
  skill_gap_report: ['Rincian penguasaan hard skill dan soft skill', 'Perbandingan dengan target industri dan radar lengkap', 'Analisis dan rencana belajar personal', 'Laporan lengkap yang dapat diunduh sebagai PDF'],
};

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ assessmentId?: string; product?: string }> }) {
  const query = await searchParams;
  const assessmentId = z.uuid().safeParse(query.assessmentId);
  const productKey = z.enum(['interest_analysis', 'skill_gap_report']).safeParse(query.product);
  if (!assessmentId.success || !productKey.success) notFound();
  const session = await auth();
  if (!session?.user?.id) {
    const returnUrl = `/app/checkout?assessmentId=${assessmentId.data}&product=${productKey.data}`;
    redirect(`/login?callbackUrl=${encodeURIComponent(returnUrl)}`);
  }
  const assessment = await db.query.assessmentResults.findFirst({
    where: and(eq(assessmentResults.id, assessmentId.data), eq(assessmentResults.userId, session.user.id)),
    columns: { id: true, quizType: true, selectedCareer: true, careerSlug: true },
  });
  if (!assessment) notFound();
  if (productKey.data === 'interest_analysis' && assessment.quizType !== 'belum_tahu_minat') notFound();
  if (productKey.data === 'skill_gap_report' && !assessment.selectedCareer && !assessment.careerSlug) redirect(`/hasil/${assessment.id}`);
  if (await hasReportEntitlement(session.user.id, assessment.id, productKey.data)) redirect(`/hasil/${assessment.id}`);
  const product = PRODUCTS_CONFIG[productKey.data];
  const simulateCheckout = isDevCheckoutPreviewEnabled();
  return <main className="min-h-screen bg-surface-page px-4 py-8 text-ink sm:py-14">
    <div className="mx-auto w-full max-w-[480px]">
      <Link href={`/hasil/${assessment.id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"><ArrowLeft aria-hidden="true" size={16} />Kembali ke hasil asesmen</Link>
      <section className="mt-7 border border-border-hair bg-surface-panel p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Pembelian sekali bayar</p>
        <h1 className="mt-4 font-showcase text-3xl font-bold tracking-tight text-ink sm:text-4xl">{product.name}</h1>
        <p className="mt-2 text-sm leading-6 text-ink-body">{product.description} {productKey.data === 'skill_gap_report' && assessment.selectedCareer ? `Target karier: ${assessment.selectedCareer}.` : ''}</p>
        <div className="mt-8 border-y border-border-hair py-6">
          {product.referencePrice && <p className="text-sm text-ink-muted">Harga referensi produk: <span className="font-showcase-mono tabular-nums">Rp{product.referencePrice.toLocaleString('id-ID')}</span></p>}
          <strong className="mt-2 block font-showcase-mono text-4xl font-semibold tracking-tight tabular-nums text-brand-primary sm:text-5xl">{product.priceWithCurrency}</strong>
          <p className="mt-1 text-sm text-ink-muted">Sekali bayar untuk hasil asesmen ini</p>
        </div>
        <h2 className="mt-7 text-sm font-semibold text-ink">Yang dibuka</h2>
        <ul className="mt-4 space-y-4">{benefits[productKey.data].map((benefit) => <li key={benefit} className="flex items-start gap-3 text-sm leading-6 text-ink-body"><Check aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-brand-primary" /><span>{benefit}</span></li>)}</ul>
        <div className="mt-8">
          <CheckoutButton assessmentId={assessment.id} productKey={productKey.data} productName={product.name} price={product.priceWithCurrency} simulateCheckout={simulateCheckout} />
          <p className="mt-3 text-center text-xs leading-5 text-ink-muted">{simulateCheckout ? 'Simulasi hanya untuk pratinjau lokal. Tidak ada pembayaran sungguhan.' : 'Checkout belum tersedia. Tidak ada tagihan yang akan dibuat.'}</p>
        </div>
        <div className="mt-7 flex items-start gap-2 border-t border-border-hair pt-5 text-xs leading-5 text-ink-muted"><LockKeyhole aria-hidden="true" size={15} className="mt-0.5 shrink-0" /><span>Pembayaran belum terhubung ke penyedia pembayaran.</span></div>
      </section>
    </div>
  </main>;
}
