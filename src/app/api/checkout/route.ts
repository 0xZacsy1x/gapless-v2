import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';

const checkoutSchema = z.object({ assessmentId: z.uuid(), productKey: z.enum(['interest_analysis', 'skill_gap_report']) }).strict();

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
    columns: { id: true, quizType: true, careerSlug: true, selectedCareer: true },
  });
  if (!assessment) {
    return NextResponse.json({ error: 'Hasil asesmen tidak ditemukan.' }, { status: 404 });
  }
  if (parsed.data.productKey === 'interest_analysis' && assessment.quizType !== 'belum_tahu_minat') {
    return NextResponse.json({ error: 'Produk tidak tersedia untuk hasil ini.' }, { status: 400 });
  }
  if (parsed.data.productKey === 'skill_gap_report' && !assessment.selectedCareer && !assessment.careerSlug) {
    return NextResponse.json({ error: 'Pilih karier pada hasil asesmen terlebih dahulu.' }, { status: 400 });
  }

  return NextResponse.json(
    { error: 'Pembayaran laporan belum tersedia.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
