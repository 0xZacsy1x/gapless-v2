'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGaplessContext } from '@/contexts/CareerContext';

export function ResultsView() {
  const router = useRouter();
  const { currentAssessmentId } = useGaplessContext();

  useEffect(() => {
    router.replace(currentAssessmentId ? `/results/${currentAssessmentId}` : '/results');
  }, [currentAssessmentId, router]);

  return <main className="min-h-screen bg-surface-page p-6 text-sm text-ink-body">Memuat hasil asesmen...</main>;
}
