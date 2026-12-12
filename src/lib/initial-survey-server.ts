import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { getOrCreateAnonymousSessionId, readAnonymousSessionId } from '@/lib/anonymous-session';
import { initialSurveyResponses } from '@/db/schema';
import type {
  CareerCertainty,
  MajorGroup,
  NearTermGoal,
  SemesterGroup,
  SurveyQuizType,
  WeeklyLearningTime,
  WorkReadiness,
  SurveyResponseDTO,
} from '@/lib/initial-survey';

export interface SurveyOwner {
  userId: string | null;
  anonymousSessionId: string | null;
}

export async function getSurveyOwner({ createAnonymous }: { createAnonymous: boolean }): Promise<SurveyOwner | null> {
  const session = await auth();
  const userId = session?.user?.id ?? null;
  if (userId) return { userId, anonymousSessionId: null };

  const anonymousSessionId = createAnonymous
    ? await getOrCreateAnonymousSessionId()
    : await readAnonymousSessionId();
  if (!anonymousSessionId) return null;

  return { userId: null, anonymousSessionId };
}

export function surveyOwnerCondition(owner: SurveyOwner) {
  return owner.userId
    ? eq(initialSurveyResponses.userId, owner.userId)
    : eq(initialSurveyResponses.anonymousSessionId, owner.anonymousSessionId!);
}

export function serializeSurveyResponse(
  row: typeof initialSurveyResponses.$inferSelect
): SurveyResponseDTO {
  return {
    id: row.id,
    quizType: row.quizType as SurveyQuizType,
    status: row.status === 'completed' ? 'completed' : 'draft',
    currentStep: row.currentStep,
    answers: {
      semesterGroup: (row.semesterGroup as SemesterGroup | null) ?? undefined,
      majorGroup: (row.majorGroup as MajorGroup | null) ?? undefined,
      majorOther: row.majorOther,
      careerCertainty: (row.careerCertainty as CareerCertainty | null) ?? undefined,
      workReadiness: (row.workReadiness as WorkReadiness | null) ?? undefined,
      nearTermGoal: (row.nearTermGoal as NearTermGoal | null) ?? undefined,
      goalOther: row.goalOther,
      weeklyLearningTime: (row.weeklyLearningTime as WeeklyLearningTime | null) ?? undefined,
    },
    startedAt: row.startedAt ? row.startedAt.toISOString() : null,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}
