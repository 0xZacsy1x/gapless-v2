import type { Metadata } from 'next';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { ResultDetailClient } from './ResultDetailClient';
import { Navbar } from '@/components/Navbar';
import { getVerifiedDevPreviewProducts } from '@/lib/dev-checkout-preview';
import { hasReportEntitlement } from '@/lib/payment_service';
import { SJT_SKILLS, SJT_SKILL_META } from '@/data/sjtBank';

export const dynamic = 'force-dynamic';

export default async function ResultDetailPage({ params }: { params: Promise<{ assessmentId: string }> }) {
  const { assessmentId } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/api/auth/signin?callbackUrl=/hasil/${assessmentId}`);
  }

  const result = await db.query.assessmentResults.findFirst({
    where: and(eq(assessmentResults.id, assessmentId), eq(assessmentResults.userId, session.user.id)),
  });

  if (!result) {
    redirect('/results');
  }

  const [hasInterestAnalysis, hasSkillGapReport, previewProducts] = await Promise.all([
    hasReportEntitlement(session.user.id, result.id, 'interest_analysis'),
    hasReportEntitlement(session.user.id, result.id, 'skill_gap_report'),
    getVerifiedDevPreviewProducts(session.user.id, result.id),
  ]);
  const activePreviews = previewProducts.filter(
    (productKey) =>
      (productKey === 'interest_analysis' && !hasInterestAnalysis) ||
      (productKey === 'skill_gap_report' && !hasSkillGapReport)
  );
  const effectiveInterestAccess =
    hasInterestAnalysis || activePreviews.includes('interest_analysis');
  const effectiveSkillGapAccess =
    hasSkillGapReport || activePreviews.includes('skill_gap_report');
  const ratings = (result.skillRatings as Record<string, number>) ?? {};
  const softSkillSummary = {
    strengths: SJT_SKILLS.filter((skill) => ratings[skill] >= 2).slice(0, 3).map((skill) => SJT_SKILL_META[skill].shortLabel),
    blindSpots: SJT_SKILLS.filter((skill) => ratings[skill] === 1).slice(0, 2).map((skill) => SJT_SKILL_META[skill].shortLabel),
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="flex-1">
        <ResultDetailClient 
            resultId={result.id} 
            quizType={result.quizType as string}
            selectedCareer={result.selectedCareer ?? null} 
            skillRatings={effectiveSkillGapAccess ? ratings : undefined}
            softSkillSummary={softSkillSummary}
            hasSkillGapResult={Boolean(result.selectedCareer && Object.keys(ratings).length > 0)}
            hasInterestAnalysis={effectiveInterestAccess}
            hasSkillGapReport={effectiveSkillGapAccess}
            previewProducts={activePreviews}
            dominantTrait={result.dominantTrait as string} 
            traitScores={effectiveInterestAccess ? (result.traitScores as Record<string, number>) ?? {} : undefined}
        />
      </main>
    </div>
  );
}
