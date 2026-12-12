'use client';

import { useEffect, useRef, useState } from 'react';
import { CircleCheck, Eye, LockKeyhole } from 'lucide-react';
import type { ReportProductKey } from '@/lib/payment_service';

type SimulationPhase = 'idle' | 'preparing' | 'processing' | 'success';

export function CheckoutButton({ assessmentId, productKey, productName, price, simulateCheckout }: {
  assessmentId: string;
  productKey: ReportProductKey;
  productName: string;
  price: string;
  simulateCheckout: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<SimulationPhase>('idle');
  const busyRef = useRef(false);

  useEffect(() => {
    if (!simulateCheckout) return;

    if (phase === 'preparing') {
      const timer = window.setTimeout(() => {
        setPhase('processing');
      }, 650);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'processing') {
      let cancelled = false;
      const timer = window.setTimeout(async () => {
        try {
          const response = await fetch('/api/dev/checkout-preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ assessmentId, productKey }),
          });
          const body: unknown = await response.json().catch(() => null);
          if (cancelled) return;
          if (!response.ok) {
            const message =
              typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
                ? body.error
                : 'Gagal menyiapkan pratinjau simulasi.';
            setError(message);
            setPhase('idle');
            busyRef.current = false;
            return;
          }
          setPhase('success');
          busyRef.current = false;
        } catch {
          if (cancelled) return;
          setError('Gagal menyiapkan pratinjau simulasi.');
          setPhase('idle');
          busyRef.current = false;
        }
      }, 650);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
  }, [phase, simulateCheckout, assessmentId, productKey]);

  async function handleCheckout() {
    if (busyRef.current) return;
    busyRef.current = true;
    setError(null);

    if (simulateCheckout) {
      setPhase('preparing');
      return;
    }

    setPending(true);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assessmentId, productKey }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
          ? body.error
          : 'Checkout belum tersedia. Coba lagi nanti.';
        setError(message);
      }
    } catch {
      setError('Checkout belum tersedia. Coba lagi nanti.');
    } finally {
      busyRef.current = false;
      setPending(false);
    }
  }

  async function handleResetSimulation() {
    if (busyRef.current) return;
    busyRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/dev/checkout-preview', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assessmentId, productKey }),
      });
      if (!response.ok) throw new Error('Gagal mengakhiri pratinjau simulasi.');
      setPhase('idle');
    } catch {
      setError('Gagal mengakhiri pratinjau simulasi.');
    } finally {
      busyRef.current = false;
      setPending(false);
    }
  }

  const simulationStatus = phase === 'preparing' ? 'Menyiapkan checkout...'
    : phase === 'processing' ? 'Memproses simulasi...'
      : phase === 'success' ? 'Simulasi pembayaran berhasil' : '';
  const buttonLabel = simulateCheckout
    ? phase === 'idle' ? `Simulasikan checkout ${price}` : simulationStatus
    : pending ? 'Memeriksa checkout...' : `Checkout ${price}`;

  return (
    <>
      {simulateCheckout && <p className="mb-4 border border-blue-tint-bd bg-blue-tint px-4 py-3 text-sm leading-6 text-blue-deep">Mode simulasi — tidak ada pembayaran sungguhan.</p>}
      {simulateCheckout && <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{simulationStatus}</span>}
      {phase !== 'success' && <button
        type="button"
        onClick={handleCheckout}
        disabled={pending || phase !== 'idle'}
        aria-busy={phase === 'preparing' || phase === 'processing' || pending}
        aria-describedby={error ? 'checkout-error' : undefined}
        className={`btn-primary btn-press flex min-h-11 w-full items-center justify-center gap-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${simulateCheckout && phase !== 'idle' ? 'checkout-simulating' : ''}`}
      >
        <LockKeyhole aria-hidden="true" size={16} />
        <span key={phase} className={phase === 'idle' ? undefined : 'checkout-status-enter'}>{buttonLabel}</span>
      </button>}
      {simulateCheckout && phase === 'success' && <div className="checkout-status-enter rounded-2xl border border-done-tint-bd bg-done-tint p-5">
        <div className="flex items-start gap-3 text-done-ink">
          <CircleCheck aria-hidden="true" size={24} className="shrink-0" />
          <div>
            <p className="font-showcase-mono text-xs font-semibold uppercase tracking-wider text-blue-deep">MODE SIMULASI — belum dibayar</p>
            <h2 className="mt-1 font-showcase text-lg font-bold">Simulasi pembayaran berhasil</h2>
            <p className="mt-2 text-sm font-semibold text-ink">{productName} · <span className="font-showcase-mono tabular-nums">{price}</span></p>
            <p className="mt-2 text-sm leading-6 text-ink-body">Pratinjau laporan siap dibuka untuk hasil asesmen ini tanpa transaksi sungguhan.</p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <a href={`/hasil/${assessmentId}`} className="btn-primary btn-press inline-flex min-h-11 flex-1 items-center justify-center gap-2 text-center text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary">
            <Eye aria-hidden="true" size={16} />
            <span>Lihat laporan simulasi</span>
          </a>
          <button type="button" onClick={handleResetSimulation} disabled={pending} className="btn-press inline-flex min-h-11 flex-1 items-center justify-center rounded-2xl border border-border bg-surface-panel px-4 py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-50">{pending ? 'Mengakhiri pratinjau...' : 'Ulangi simulasi'}</button>
        </div>
      </div>}
      {error && <p id="checkout-error" role="alert" className="mt-3 text-center text-sm text-status-danger">{error}</p>}
    </>
  );
}
