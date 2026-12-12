import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { initialSurveyResponses } from '@/db/schema';
import { INITIAL_SURVEY_VERSION, InitialSurveyStartSchema } from '@/lib/initial-survey';
import { getSurveyOwner, serializeSurveyResponse, surveyOwnerCondition } from '@/lib/initial-survey-server';

export async function GET() {
  try {
    const owner = await getSurveyOwner({ createAnonymous: false });

    if (!owner) {
      return NextResponse.json({ completed: false, quizType: null, responseId: null, draftQuizType: null });
    }

    const ownerWhere = surveyOwnerCondition(owner);

    const completed = await db.query.initialSurveyResponses.findFirst({
      where: and(ownerWhere, eq(initialSurveyResponses.status, 'completed')),
      orderBy: desc(initialSurveyResponses.completedAt),
    });
    if (completed) {
      return NextResponse.json({
        completed: true,
        quizType: completed.quizType,
        responseId: completed.id,
        draftQuizType: null,
      });
    }

    const draft = await db.query.initialSurveyResponses.findFirst({
      where: and(ownerWhere, eq(initialSurveyResponses.status, 'draft')),
      orderBy: desc(initialSurveyResponses.startedAt),
    });

    return NextResponse.json({
      completed: false,
      quizType: null,
      responseId: null,
      draftQuizType: draft?.quizType ?? null,
    });
  } catch (error) {
    console.error('Failed to check initial survey status:', error);
    return NextResponse.json({ error: 'Gagal memeriksa status survei.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const parsed = InitialSurveyStartSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: 'Permintaan survei tidak valid.' }, { status: 400 });
    }

    const owner = await getSurveyOwner({ createAnonymous: true });
    if (!owner) {
      return NextResponse.json({ error: 'Sesi survei tidak tersedia.' }, { status: 400 });
    }

    const quizType = parsed.data.quizType ?? 'belum_tahu_minat';
    const ownerWhere = surveyOwnerCondition(owner);

    if (parsed.data.responseId) {
      const known = await db.query.initialSurveyResponses.findFirst({
        where: and(
          eq(initialSurveyResponses.id, parsed.data.responseId),
          ownerWhere,
          eq(initialSurveyResponses.quizType, quizType)
        ),
      });
      if (known) {
        return NextResponse.json({ response: serializeSurveyResponse(known) });
      }
    }

    const completed = await db.query.initialSurveyResponses.findFirst({
      where: and(ownerWhere, eq(initialSurveyResponses.status, 'completed')),
      orderBy: desc(initialSurveyResponses.completedAt),
    });
    if (completed) {
      return NextResponse.json({ response: serializeSurveyResponse(completed) });
    }

    const existing = await db.query.initialSurveyResponses.findFirst({
      where: and(ownerWhere, eq(initialSurveyResponses.quizType, quizType), eq(initialSurveyResponses.status, 'draft')),
      orderBy: desc(initialSurveyResponses.startedAt),
    });
    if (existing) {
      return NextResponse.json({ response: serializeSurveyResponse(existing) });
    }

    try {
      const [created] = await db
        .insert(initialSurveyResponses)
        .values({
          userId: owner.userId,
          anonymousSessionId: owner.anonymousSessionId,
          quizType,
          surveyVersion: INITIAL_SURVEY_VERSION,
          status: 'draft',
          currentStep: 1,
        })
        .returning();

      return NextResponse.json({ response: serializeSurveyResponse(created) }, { status: 201 });
    } catch (error) {
      const raced = await db.query.initialSurveyResponses.findFirst({
        where: and(ownerWhere, eq(initialSurveyResponses.quizType, quizType), eq(initialSurveyResponses.status, 'draft')),
        orderBy: desc(initialSurveyResponses.startedAt),
      });
      if (raced) {
        return NextResponse.json({ response: serializeSurveyResponse(raced) });
      }
      throw error;
    }
  } catch (error) {
    console.error('Failed to start initial survey:', error);
    return NextResponse.json({ error: 'Gagal memulai survei.' }, { status: 500 });
  }
}
