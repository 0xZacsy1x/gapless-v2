import { NextRequest, NextResponse } from 'next/server';
import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import {
  hasDevPreviewAccess,
  isDevCheckoutPreviewEnabled,
} from '@/lib/dev-checkout-preview';
import { getOrCreateReportContent } from '@/lib/report_generator';
import { PdfDocument } from '@/lib/pdf_document';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  if (!isDevCheckoutPreviewEnabled()) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsedId = z.uuid().safeParse((await params).assessmentId);
    if (!parsedId.success) {
      return NextResponse.json({ error: 'Asesmen tidak valid' }, { status: 400 });
    }
    const assessmentId = parsedId.data;

    const assessment = await db.query.assessmentResults.findFirst({
      where: and(
        eq(assessmentResults.id, assessmentId),
        eq(assessmentResults.userId, session.user.id)
      ),
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Asesmen tidak ditemukan atau akses ditolak' }, { status: 404 });
    }

    const hasPreview = await hasDevPreviewAccess(session.user.id, assessment.id, 'skill_gap_report');
    if (!hasPreview) {
      return NextResponse.json(
        { error: 'Pratinjau simulasi Laporan Skill Gap Mendalam tidak aktif.' },
        { status: 403 }
      );
    }

    const reportData = await getOrCreateReportContent({
      assessmentId,
      userId: session.user.id,
      persist: false,
    });

    const pdfBuffer = await renderToBuffer(
      // @react-pdf/renderer expects its own element type, while React 19 supplies a wider one.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      React.createElement(PdfDocument, { report: reportData, isPreviewMode: true }) as any
    );

    const careerTitle = assessment.selectedCareer || 'General Career';
    const cleanRole = (reportData.targetRole || careerTitle)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    const filename = `Gapless-SIMULASI-${cleanRole}.pdf`;

    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
      },
    });
  } catch (error: unknown) {
    console.error('Error rendering dev preview PDF report:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal membuat dokumen PDF pratinjau' },
      { status: 500 }
    );
  }
}
