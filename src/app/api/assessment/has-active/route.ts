import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { readAnonymousSessionId } from '@/lib/anonymous-session';

export async function GET(req: Request) {
  try {
    const session = await auth();
    const anonymousSessionId = session?.user?.id ? null : await readAnonymousSessionId();
    if (!session?.user?.id && !anonymousSessionId) {
      return NextResponse.json({ hasActive: false });
    }

    const { searchParams } = new URL(req.url);
    const parsedQuizType = z.enum(['belum_tahu_minat', 'sudah_tahu_minat']).safeParse(searchParams.get('quizType'));
    const quizType = parsedQuizType.success ? parsedQuizType.data : 'belum_tahu_minat';

    const activeResult = await db.query.assessmentResults.findFirst({
      where: and(
        session?.user?.id
          ? eq(assessmentResults.userId, session.user.id)
          : eq(assessmentResults.anonymousSessionId, anonymousSessionId!),
        eq(assessmentResults.quizType, quizType),
        eq(assessmentResults.isActive, true)
      ),
    });

    return NextResponse.json({ hasActive: !!activeResult });
  } catch (error) {
    console.error('Failed to check active assessment:', error);
    return NextResponse.json({ hasActive: false }, { status: 500 });
  }
}
