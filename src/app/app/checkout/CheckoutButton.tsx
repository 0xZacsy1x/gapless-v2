'use client';

import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';

export function CheckoutButton({ assessmentId }: { assessmentId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assessmentId }),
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
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleCheckout}
        disabled={pending}
        aria-describedby={error ? 'checkout-error' : undefined}
        className="btn-primary btn-press flex min-h-11 w-full items-center justify-center gap-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      >
        <LockKeyhole aria-hidden="true" size={16} />
        {pending ? 'Memeriksa checkout...' : 'Checkout Rp9.900'}
      </button>
      {error && <p id="checkout-error" role="alert" className="mt-3 text-center text-sm text-status-danger">{error}</p>}
    </>
  );
}
