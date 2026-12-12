import { and, eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResultFeedback, assessmentResults } from '@/db/schema';
import { readAnonymousSessionId } from '@/lib/anonymous-session';
import { getVerifiedDevPreviewProducts } from '@/lib/dev-checkout-preview';
import { hasReportEntitlement } from '@/lib/payment_service';
import type {
  ResultFeedbackAccessContext,
  ResultFeedbackDTO,
  ResultFeedbackType,
} from '@/lib/result-feedback';

export interface FeedbackOwner {
  userId: string | null;
  anonymousSessionId: string | null;
}

export interface FeedbackResult {
  id: string;
  quizType: string;
  selectedCareer: string | null;
  careerSlug: string | null;
  skillRatings: unknown;
}

export async function getFeedbackOwner(): Promise<FeedbackOwner | null> {
  const session = await auth();
  const userId = session?.user?.id ?? null;
  if (userId) return { userId, anonymousSessionId: null };

  const anonymousSessionId = await readAnonymousSessionId();
  if (!anonymousSessionId) return null;
  return { userId: null, anonymousSessionId };
}

export function feedbackOwnerCondition(owner: FeedbackOwner) {
  return owner.userId
    ? eq(assessmentResults.userId, owner.userId)
    : eq(assessmentResults.anonymousSessionId, owner.anonymousSessionId!);
}

export function feedbackRowOwnerCondition(owner: FeedbackOwner) {
  return owner.userId
    ? eq(assessmentResultFeedback.userId, owner.userId)
    : eq(assessmentResultFeedback.anonymousSessionId, owner.anonymousSessionId!);
}

export async function getOwnedAssessmentResult(
  owner: FeedbackOwner,
  assessmentId: string
): Promise<FeedbackResult | null> {
  const result = await db.query.assessmentResults.findFirst({
    where: and(eq(assessmentResults.id, assessmentId), feedbackOwnerCondition(owner)),
    columns: {
      id: true,
      quizType: true,
      selectedCareer: true,
      careerSlug: true,
      skillRatings: true,
    },
  });
  return result ?? null;
}

export function isFeedbackTypeAvailable(result: FeedbackResult, type: ResultFeedbackType): boolean {
  if (type === 'interest') return result.quizType === 'belum_tahu_minat';
  return Boolean(
    (result.selectedCareer || result.careerSlug) &&
    result.skillRatings &&
    typeof result.skillRatings === 'object' &&
    Object.keys(result.skillRatings).length > 0
  );
}

export function isFeedbackTypeAvailableForOwner(
  owner: FeedbackOwner,
  result: FeedbackResult,
  type: ResultFeedbackType
): boolean {
  // Preview anonim hanya menampilkan hasil minat, bukan ringkasan skill gap.
  if (!owner.userId && type === 'skill_gap') return false;
  return isFeedbackTypeAvailable(result, type);
}

export async function resolveFeedbackAccessContext(
  owner: FeedbackOwner,
  result: FeedbackResult,
  type: ResultFeedbackType
): Promise<ResultFeedbackAccessContext | null> {
  if (!owner.userId || !isFeedbackTypeAvailable(result, type)) return null;

  const productKey = type === 'interest' ? 'interest_analysis' : 'skill_gap_report';
  const [hasPaidReport, previewProducts] = await Promise.all([
    hasReportEntitlement(owner.userId, result.id, productKey),
    getVerifiedDevPreviewProducts(owner.userId, result.id),
  ]);

  if (hasPaidReport) return 'paid_report';
  if (previewProducts.includes(productKey)) return 'dev_preview';
  return null;
}

export function serializeResultFeedback(
  row: typeof assessmentResultFeedback.$inferSelect
): ResultFeedbackDTO {
  return {
    id: row.id,
    assessmentResultId: row.assessmentResultId,
    assessmentType: row.assessmentType as ResultFeedbackType,
    questionnaireVersion: row.questionnaireVersion,
    assessmentVersion: row.assessmentVersion,
    rating: row.rating,
    reasons: row.reasons,
    otherText: row.otherText,
    accessContext: row.accessContext as ResultFeedbackAccessContext,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
