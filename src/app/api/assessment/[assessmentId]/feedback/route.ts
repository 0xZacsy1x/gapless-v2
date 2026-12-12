import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { transactionDb } from '@/db/transaction';
import { assessmentResultFeedback } from '@/db/schema';
import {
  RESULT_FEEDBACK_VERSION,
  isResultFeedbackType,
  normalizeResultFeedbackInput,
} from '@/lib/result-feedback';
import {
  feedbackRowOwnerCondition,
  getFeedbackOwner,
  getOwnedAssessmentResult,
  isFeedbackTypeAvailableForOwner,
  resolveFeedbackAccessContext,
  serializeResultFeedback,
} from '@/lib/result-feedback-server';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  try {
    const { assessmentId } = await params;
    if (!z.uuid().safeParse(assessmentId).success) {
      return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
    }

    const type = new URL(req.url).searchParams.get('type');
    if (!isResultFeedbackType(type)) {
      return NextResponse.json({ error: 'Tipe masukan tidak valid.' }, { status: 400 });
    }

    const owner = await getFeedbackOwner();
    if (!owner) {
      return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
    }

    const result = await getOwnedAssessmentResult(owner, assessmentId);
    if (!result || !isFeedbackTypeAvailableForOwner(owner, result, type) ||
      !await resolveFeedbackAccessContext(owner, result, type)) {
      return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
    }

    const feedback = await db.query.assessmentResultFeedback.findFirst({
      where: and(
        eq(assessmentResultFeedback.assessmentResultId, result.id),
        eq(assessmentResultFeedback.assessmentType, type),
        eq(assessmentResultFeedback.questionnaireVersion, RESULT_FEEDBACK_VERSION),
        feedbackRowOwnerCondition(owner)
      ),
    });

    return NextResponse.json({ feedback: feedback ? serializeResultFeedback(feedback) : null });
  } catch (error) {
    console.error('Failed to load assessment feedback:', error);
    return NextResponse.json({ error: 'Gagal memuat masukan.' }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  try {
    const { assessmentId } = await params;
    if (!z.uuid().safeParse(assessmentId).success) {
      return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
    }

    const normalized = normalizeResultFeedbackInput(await req.json().catch(() => null));
    if (!normalized.ok) {
      return NextResponse.json({ error: normalized.error }, { status: 400 });
    }

    const owner = await getFeedbackOwner();
    if (!owner) {
      return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
    }

    const result = await getOwnedAssessmentResult(owner, assessmentId);
    if (!result || !isFeedbackTypeAvailableForOwner(owner, result, normalized.value.assessmentType)) {
      return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
    }

    const accessContext = await resolveFeedbackAccessContext(owner, result, normalized.value.assessmentType);
    if (!accessContext) {
      return NextResponse.json({ error: 'Analisis lengkap untuk hasil ini belum terbuka.' }, { status: 403 });
    }
    const now = new Date();

    const saved = await transactionDb.transaction(async (tx) => {
      const existing = await tx.query.assessmentResultFeedback.findFirst({
        where: and(
          eq(assessmentResultFeedback.assessmentResultId, result.id),
          eq(assessmentResultFeedback.assessmentType, normalized.value.assessmentType),
          eq(assessmentResultFeedback.questionnaireVersion, RESULT_FEEDBACK_VERSION),
          feedbackRowOwnerCondition(owner)
        ),
      });

      if (existing) {
        const [updated] = await tx
          .update(assessmentResultFeedback)
          .set({
            rating: normalized.value.rating,
            reasons: normalized.value.reasons,
            otherText: normalized.value.otherText,
            updatedAt: now,
          })
          .where(eq(assessmentResultFeedback.id, existing.id))
          .returning();
        return updated;
      }

      const [inserted] = await tx
        .insert(assessmentResultFeedback)
        .values({
          assessmentResultId: result.id,
          assessmentType: normalized.value.assessmentType,
          questionnaireVersion: RESULT_FEEDBACK_VERSION,
          assessmentVersion: null,
          rating: normalized.value.rating,
          reasons: normalized.value.reasons,
          otherText: normalized.value.otherText,
          userId: owner.userId,
          anonymousSessionId: owner.anonymousSessionId,
          accessContext,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) return inserted;

      const [updated] = await tx
        .update(assessmentResultFeedback)
        .set({
          rating: normalized.value.rating,
          reasons: normalized.value.reasons,
          otherText: normalized.value.otherText,
          updatedAt: now,
        })
        .where(and(
          eq(assessmentResultFeedback.assessmentResultId, result.id),
          eq(assessmentResultFeedback.assessmentType, normalized.value.assessmentType),
          eq(assessmentResultFeedback.questionnaireVersion, RESULT_FEEDBACK_VERSION),
          feedbackRowOwnerCondition(owner)
        ))
        .returning();
      return updated;
    });

    if (!saved) {
      return NextResponse.json({ error: 'Gagal menyimpan masukan.' }, { status: 500 });
    }

    return NextResponse.json({ feedback: serializeResultFeedback(saved) });
  } catch (error) {
    console.error('Failed to save assessment feedback:', error);
    return NextResponse.json({ error: 'Gagal menyimpan masukan.' }, { status: 500 });
  }
}
