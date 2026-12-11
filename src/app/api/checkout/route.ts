import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';

const checkoutSchema = z.object({ assessmentId: z.uuid() }).strict();

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Masuk untuk melanjutkan checkout.' }, { status: 401 });
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Hasil asesmen tidak valid.' }, { status: 400 });
  }

  const assessment = await db.query.assessmentResults.findFirst({
    where: and(
      eq(assessmentResults.id, parsed.data.assessmentId),
      eq(assessmentResults.userId, session.user.id)
    ),
    columns: { id: true, careerSlug: true, selectedCareer: true },
  });
  if (!assessment) {
    return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
  }
  if (!assessment.selectedCareer && !assessment.careerSlug) {
    return NextResponse.json({ error: 'Pilih karier pada hasil asesmen terlebih dahulu.' }, { status: 400 });
  }

  return NextResponse.json(
    { error: 'Pembayaran laporan Skill Gap belum tersedia.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
