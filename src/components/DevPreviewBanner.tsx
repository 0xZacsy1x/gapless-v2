'use client';

import { useState } from 'react';
import { Eye, Loader2, X } from 'lucide-react';
import type { ReportProductKey } from '@/lib/payment_service';

const PRODUCT_LABELS: Record<ReportProductKey, string> = {
  interest_analysis: 'Analisis Lengkap Hasil Asesmen Minat',
  skill_gap_report: 'Laporan Skill Gap Mendalam',
};

export function DevPreviewBanner({
  productKey,
  assessmentId,
}: {
  productKey: ReportProductKey;
  assessmentId: string;
}) {
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEndPreview() {
    if (ending) return;
    setEnding(true);
    setError(null);
    try {
      const res = await fetch('/api/dev/checkout-preview', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assessmentId, productKey }),
      });
      if (!res.ok) {
        throw new Error('Gagal mengakhiri mode simulasi.');
      }
      window.location.replace(`/hasil/${assessmentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengakhiri mode simulasi.');
      setEnding(false);
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-40 border-b border-blue-tint-bd bg-blue-tint px-4 py-3 text-blue-deep print:hidden"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 sm:items-center">
          <Eye aria-hidden="true" size={18} className="mt-0.5 shrink-0 sm:mt-0" />
          <div className="min-w-0">
            <p className="font-showcase-mono text-xs font-semibold uppercase tracking-wider text-blue-deep">
              MODE SIMULASI — belum dibayar
            </p>
            <p className="mt-0.5 text-sm text-ink-body">
              Pratinjau lokal untuk <span className="font-semibold text-ink">{PRODUCT_LABELS[productKey]}</span>. Tidak ada pembayaran atau transaksi sungguhan.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleEndPreview}
          disabled={ending}
          className="btn-press inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface-panel px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-50"
        >
          {ending ? (
            <>
              <Loader2 aria-hidden="true" size={16} className="animate-spin motion-reduce:animate-none" />
              <span>Mengakhiri...</span>
            </>
          ) : (
            <>
              <X aria-hidden="true" size={16} />
              <span>Akhiri simulasi</span>
            </>
          )}
        </button>
      </div>
      {error && (
        <p role="alert" className="mx-auto mt-2 max-w-6xl text-xs font-medium text-ink">
          {error}
        </p>
      )}
    </div>
  );
}
