import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { initialSurveyResponses } from '@/db/schema';
import { InitialSurveyDraftSchema, normalizeSurveyDraftAnswers } from '@/lib/initial-survey';
import { getSurveyOwner, serializeSurveyResponse, surveyOwnerCondition } from '@/lib/initial-survey-server';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!z.uuid().safeParse(id).success) {
      return NextResponse.json({ error: 'Survei tidak ditemukan.' }, { status: 404 });
    }

    const parsed = InitialSurveyDraftSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: 'Jawaban survei tidak valid.' }, { status: 400 });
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

    const patch: Partial<typeof initialSurveyResponses.$inferInsert> = {};
    if (parsed.data.currentStep !== undefined) {
      patch.currentStep = parsed.data.currentStep;
    }
    if (parsed.data.answers) {
      const answers = normalizeSurveyDraftAnswers(parsed.data.answers);
      if (answers.semesterGroup !== undefined) patch.semesterGroup = answers.semesterGroup;
      if (answers.majorGroup !== undefined) patch.majorGroup = answers.majorGroup;
      if (answers.majorOther !== undefined) patch.majorOther = answers.majorOther;
      if (answers.careerCertainty !== undefined) patch.careerCertainty = answers.careerCertainty;
      if (answers.workReadiness !== undefined) patch.workReadiness = answers.workReadiness;
      if (answers.nearTermGoal !== undefined) patch.nearTermGoal = answers.nearTermGoal;
      if (answers.goalOther !== undefined) patch.goalOther = answers.goalOther;
      if (answers.weeklyLearningTime !== undefined) patch.weeklyLearningTime = answers.weeklyLearningTime;
    }

    const [updated] = await db
      .update(initialSurveyResponses)
      .set(patch)
      .where(and(eq(initialSurveyResponses.id, id), ownerWhere, eq(initialSurveyResponses.status, 'draft')))
      .returning();

    if (!updated) {
      const current = await db.query.initialSurveyResponses.findFirst({
        where: and(eq(initialSurveyResponses.id, id), ownerWhere),
      });
      if (current) {
        return NextResponse.json({ response: serializeSurveyResponse(current) });
      }
      return NextResponse.json({ error: 'Survei tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ response: serializeSurveyResponse(updated) });
  } catch (error) {
    console.error('Failed to save initial survey draft:', error);
    return NextResponse.json({ error: 'Gagal menyimpan jawaban survei.' }, { status: 500 });
  }
}
