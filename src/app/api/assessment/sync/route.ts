import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { transactionDb } from '@/db/transaction';
import { assessmentResults, roadmapProgress, initialSurveyResponses } from '@/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { computeTraitScores, getDominantTrait, CAREER_PROFILES, ASSESSMENT_QUESTIONS } from '@/data/gaplessData';
import { z } from 'zod';
import { getOrCreateAnonymousSessionId } from '@/lib/anonymous-session';
import { allowAnonymousAssessment, getAssessmentClientIp } from '@/lib/assessment-rate-limit';
import { hasReportEntitlement } from '@/lib/payment_service';

const TraitSchema = z.enum(['The Thinker', 'The Creator', 'The Connector', 'The Builder']);
const RequestSchema = z.object({
  assessmentId: z.uuid().nullish(),
  rawAnswers: z.record(z.string(), z.number().int().min(0).max(10)),
  traitScores: z.record(z.string(), z.number().finite()).optional(),
  selectedCareer: z.string().max(200).nullable().optional(),
  skillRatings: z.record(z.string(), z.number().int().min(0).max(3)).nullable().optional(),
  quizType: z.enum(['belum_tahu_minat', 'sudah_tahu_minat']).optional(),
  dominantTrait: TraitSchema.nullable().optional(),
  surveyResponseId: z.uuid().nullish(),
}).strict().superRefine((input, context) => {
  if ((input.quizType || 'belum_tahu_minat') !== 'belum_tahu_minat') return;
  for (const question of ASSESSMENT_QUESTIONS) {
    const answer = input.rawAnswers[String(question.id)];
    if (answer === undefined || answer >= question.options.length) {
      context.addIssue({
        code: 'custom',
        path: ['rawAnswers', String(question.id)],
        message: 'Jawaban asesmen belum lengkap atau tidak valid',
      });
    }
  }
});

class MissingResultError extends Error {}
class FrozenPaidResultError extends Error {}

export async function POST(req: Request) {
  try {
    const rawBody = await req.json().catch(() => null);
    const validationResult = RequestSchema.safeParse(rawBody);
    if (!validationResult.success) {
      return NextResponse.json({ error: 'Bad Request', details: validationResult.error.format() }, { status: 400 });
    }

    const session = await auth();
    const userId = session?.user?.id || null;
    const anonymousSessionId = userId ? null : await getOrCreateAnonymousSessionId();
    const { assessmentId, rawAnswers, selectedCareer, skillRatings, surveyResponseId } = validationResult.data;
    const quizType = validationResult.data.quizType || 'belum_tahu_minat';
    let finalDominantTrait = validationResult.data.dominantTrait;

    let careerSlug: string | null = null;
    let actualTrait = finalDominantTrait;
    if (selectedCareer) {
      const profile = CAREER_PROFILES.find((p) => p.title === selectedCareer);
      if (profile) {
        careerSlug = profile.id;
        actualTrait = profile.trait;
      }
    }

    if (quizType === 'belum_tahu_minat') {
      // Preserve the existing server-side scoring calculation.
      const serverTraitScores = computeTraitScores(rawAnswers);
      const serverDominantTrait = getDominantTrait(serverTraitScores);
      if (!serverDominantTrait) {
        return NextResponse.json({ error: 'Failed to compute dominant trait' }, { status: 400 });
      }
      finalDominantTrait = serverDominantTrait;
    } else if (!finalDominantTrait) {
      finalDominantTrait = actualTrait || 'The Thinker';
    }

    if (!assessmentId && !userId && !await allowAnonymousAssessment(getAssessmentClientIp(req))) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan. Coba lagi dalam 24 jam.' },
        { status: 429 }
      );
    }

    const ownerWhere = userId
      ? eq(assessmentResults.userId, userId)
      : eq(assessmentResults.anonymousSessionId, anonymousSessionId!);

    const result = await transactionDb.transaction(async (tx) => {
      let saved;
      if (assessmentId) {
        const existing = await tx.query.assessmentResults.findFirst({
          where: and(eq(assessmentResults.id, assessmentId), ownerWhere),
        });
        if (!existing) throw new MissingResultError();
        if (userId) {
          const [interestPaid, gapPaid] = await Promise.all([
            hasReportEntitlement(userId, assessmentId, 'interest_analysis'),
            hasReportEntitlement(userId, assessmentId, 'skill_gap_report'),
          ]);
          if (interestPaid && quizType === 'belum_tahu_minat' && JSON.stringify(rawAnswers) !== JSON.stringify(existing.rawAnswers)) {
            throw new FrozenPaidResultError();
          }
          if (gapPaid && ((skillRatings && JSON.stringify(skillRatings) !== JSON.stringify(existing.skillRatings)) || (selectedCareer && selectedCareer !== existing.selectedCareer))) {
            throw new FrozenPaidResultError();
          }
        }
        const continuingInterest = existing.quizType === 'belum_tahu_minat' && quizType === 'sudah_tahu_minat';

        let updatedTraitScores = existing.traitScores as Record<string, number> | undefined;
        if (!updatedTraitScores || quizType === 'belum_tahu_minat') {
          const computed = computeTraitScores(rawAnswers);
          const hasValidComputed = Object.values(computed).some((value) => typeof value === 'number' && value > 0);
          if (hasValidComputed) updatedTraitScores = computed;
          else if (!updatedTraitScores) {
            updatedTraitScores = { 'The Thinker': 0, 'The Creator': 0, 'The Connector': 0, 'The Builder': 0 };
          }
        }

        [saved] = await tx.update(assessmentResults).set({
          rawAnswers: continuingInterest ? existing.rawAnswers : rawAnswers,
          traitScores: updatedTraitScores,
          dominantTrait: continuingInterest ? existing.dominantTrait : (finalDominantTrait || existing.dominantTrait || 'The Thinker'),
          selectedCareer: selectedCareer || existing.selectedCareer || null,
          careerSlug: careerSlug || existing.careerSlug || null,
          skillRatings: skillRatings || existing.skillRatings || null,
        }).where(and(eq(assessmentResults.id, assessmentId), ownerWhere)).returning();
        if (!saved) throw new MissingResultError();
      } else {
        await tx.update(assessmentResults).set({ isActive: false }).where(and(
          ownerWhere,
          eq(assessmentResults.quizType, quizType),
          eq(assessmentResults.isActive, true)
        ));

        [saved] = await tx.insert(assessmentResults).values({
          userId,
          anonymousSessionId,
          quizType,
          isActive: true,
          rawAnswers,
          traitScores: quizType === 'belum_tahu_minat'
            ? computeTraitScores(rawAnswers)
            : { 'The Thinker': 0, 'The Creator': 0, 'The Connector': 0, 'The Builder': 0 },
          dominantTrait: finalDominantTrait,
          selectedCareer: selectedCareer || null,
          careerSlug,
          skillRatings: skillRatings || null,
        }).returning();
      }

      if (saved && careerSlug && userId) {
        await tx.insert(roadmapProgress).values({
          userId,
          careerSlug,
          moduleStatuses: {},
        }).onConflictDoNothing();
      }

      if (saved && surveyResponseId) {
        const surveyOwnerWhere = userId
          ? eq(initialSurveyResponses.userId, userId)
          : eq(initialSurveyResponses.anonymousSessionId, anonymousSessionId!);
        await tx.update(initialSurveyResponses)
          .set({ assessmentResultId: saved.id })
          .where(and(
            eq(initialSurveyResponses.id, surveyResponseId),
            surveyOwnerWhere,
            eq(initialSurveyResponses.quizType, quizType),
            eq(initialSurveyResponses.status, 'completed'),
            isNull(initialSurveyResponses.assessmentResultId)
          ));
      }

      return saved;
    });

    return NextResponse.json({ success: true, result: { id: result.id } });
  } catch (error) {
    if (error instanceof MissingResultError) {
      return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });
    }
    if (error instanceof FrozenPaidResultError) {
      return NextResponse.json({ error: 'Hasil dengan laporan terverifikasi tidak dapat diubah. Mulai asesmen baru.' }, { status: 409 });
    }
    console.error('Failed to sync assessment result:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
