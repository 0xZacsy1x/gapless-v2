import type { Metadata } from 'next';
import { AssessmentPageClient } from './AssessmentPageClient';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Mulai Tes Karier Gratis — Gapless',
  description:
    'Ikuti tes minat karier gratis di Gapless. Hanya 5-7 menit untuk mendapat rekomendasi karier personal dan analisis skill gap berbasis AI.',
  alternates: {
    canonical: 'https://www.gapless.id/assessment',
  },
};

export default function AssessmentPage() {
  return (
    <Suspense fallback={<div>Memuat...</div>}>
      <AssessmentPageClient />
    </Suspense>
  );
}
