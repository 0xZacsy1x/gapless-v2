import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { hasReportEntitlement } from '@/lib/payment_service';
import { getOrCreateReportContent } from '@/lib/report_generator';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { assessmentId } = await params;

    // 1. Cek kepemilikan asesmen
    const assessment = await db.query.assessmentResults.findFirst({
      where: and(
        eq(assessmentResults.id, assessmentId),
        eq(assessmentResults.userId, session.user.id)
      ),
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Asesmen tidak ditemukan atau akses ditolak' }, { status: 404 });
    }

    // 2. Cek status pembelian Laporan Gap
    const isPurchased = await hasReportEntitlement(session.user.id, assessment.id, 'skill_gap_report');
    if (!isPurchased) {
      return NextResponse.json(
        {
          error: 'Payment Required',
          message: 'Laporan Skill Gap Mendalam memerlukan pembelian.',
        },
        { status: 403 }
      );
    }

    const searchParams = req.nextUrl.searchParams;
    const forceRegenerate = searchParams.get('force') === 'true';

    // 3. Ambil / Generate konten laporan
    const reportData = await getOrCreateReportContent({
      assessmentId,
      userId: session.user.id,
      forceRegenerate,
    });

    return NextResponse.json({
      success: true,
      report: reportData,
    });
  } catch (error: unknown) {
    console.error('Error fetching report content:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal memuat konten laporan' },
      { status: 500 }
    );
  }
}
