import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { initialSurveyResponses } from '@/db/schema';
import { INITIAL_SURVEY_STEP_COUNT, InitialSurveyAnswersSchema, normalizeSurveyAnswers } from '@/lib/initial-survey';
import { getSurveyOwner, serializeSurveyResponse, surveyOwnerCondition } from '@/lib/initial-survey-server';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!z.uuid().safeParse(id).success) {
      return NextResponse.json({ error: 'Survei tidak ditemukan.' }, { status: 404 });
    }

    const owner = await getSurveyOwner({ createAnonymous: false });
    if (!owner) {
      return NextResponse.json({ error: 'Survei tidak ditemukan.' }, { status: 404 });
    }

    const ownerWhere = surveyOwnerCondition(owner);
    const existing = await db.query.initialSurveyResponses.findFirst({
      where: and(eq(initialSurveyResponses.id, id), ownerWhere),
    });
    if (!existing) {
      return NextResponse.json({ error: 'Survei tidak ditemukan.' }, { status: 404 });
    }
    if (existing.status === 'completed') {
      return NextResponse.json({ response: serializeSurveyResponse(existing) });
    }

    const parsed = InitialSurveyAnswersSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Jawaban survei belum lengkap atau tidak valid.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const answers = normalizeSurveyAnswers(parsed.data);
    const [updated] = await db
      .update(initialSurveyResponses)
      .set({
        status: 'completed',
        currentStep: INITIAL_SURVEY_STEP_COUNT,
        completedAt: new Date(),
        semesterGroup: answers.semesterGroup,
        majorGroup: answers.majorGroup,
        majorOther: answers.majorOther,
        careerCertainty: answers.careerCertainty,
        workReadiness: answers.workReadiness,
        nearTermGoal: answers.nearTermGoal,
        goalOther: answers.goalOther,
        weeklyLearningTime: answers.weeklyLearningTime,
      })
      .where(and(eq(initialSurveyResponses.id, id), ownerWhere, eq(initialSurveyResponses.status, 'draft')))
      .returning();

    if (!updated) {
      const current = await db.query.initialSurveyResponses.findFirst({
        where: and(eq(initialSurveyResponses.id, id), ownerWhere),
      });
      if (current?.status === 'completed') {
        return NextResponse.json({ response: serializeSurveyResponse(current) });
      }
      return NextResponse.json({ error: 'Survei tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ response: serializeSurveyResponse(updated) });
  } catch (error) {
    console.error('Failed to complete initial survey:', error);
    return NextResponse.json({ error: 'Gagal menyimpan jawaban survei.' }, { status: 500 });
  }
}
