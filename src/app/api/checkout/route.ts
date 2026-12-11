import { NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Masuk untuk melanjutkan checkout.' }, { status: 401 });
  }

  return NextResponse.json(
    { error: 'Pembayaran belum dikonfigurasi.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
