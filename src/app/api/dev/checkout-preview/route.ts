import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import {
  clearDevPreviewSessionCookie,
  createDevPreviewSessionCookie,
  isDevCheckoutPreviewEnabled,
  verifyOwnedAssessmentForProduct,
} from '@/lib/dev-checkout-preview';

const CreatePreviewSchema = z
  .object({
    assessmentId: z.uuid(),
    productKey: z.enum(['interest_analysis', 'skill_gap_report']),
  })
  .strict();

const DeletePreviewSchema = CreatePreviewSchema;

export async function POST(request: Request) {
  if (!isDevCheckoutPreviewEnabled()) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Masuk untuk melanjutkan pratinjau.' }, { status: 401 });
  }

  const parsed = CreatePreviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Permintaan pratinjau tidak valid.' }, { status: 400 });
  }

  const ownership = await verifyOwnedAssessmentForProduct(
    session.user.id,
    parsed.data.assessmentId,
    parsed.data.productKey
  );
  if (!ownership.ok) {
    return NextResponse.json({ error: ownership.error }, { status: ownership.status });
  }

  const created = await createDevPreviewSessionCookie({
    userId: session.user.id,
    assessmentId: parsed.data.assessmentId,
    productKey: parsed.data.productKey,
  });

  if (!created) {
    return NextResponse.json({ error: 'Pratinjau simulasi tidak tersedia.' }, { status: 404 });
  }

  return NextResponse.json(
    {
      ok: true,
      simulation: true,
      assessmentId: parsed.data.assessmentId,
      productKey: parsed.data.productKey,
      previewUrl: `/hasil/${parsed.data.assessmentId}`,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function DELETE(request: Request) {
  if (!isDevCheckoutPreviewEnabled()) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const rawBody = await request.json().catch(() => null);
  if (rawBody !== null) {
    const parsed = DeletePreviewSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Permintaan pratinjau tidak valid.' }, { status: 400 });
    }
    await clearDevPreviewSessionCookie(parsed.data);
  } else {
    await clearDevPreviewSessionCookie();
  }

  return NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
