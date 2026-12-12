import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import { findCareerProfile, getSkillGapData } from '@/data/gaplessData';
import {
  hasDevPreviewAccess,
  isDevCheckoutPreviewEnabled,
} from '@/lib/dev-checkout-preview';
import { checkRateLimit } from '@/lib/rateLimit';

const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const RequestSchema = z.object({
  assessmentId: z.uuid(),
});

const GapInsightSchema = z.object({
  basis_penilaian: z.string().describe("Sumber data atau dasar evaluasi skill ini. Harus persis atau setara dengan kalimat: 'Berdasarkan profil role yang kamu pilih'"),
  kesesuaian: z.array(z.string()).describe("Daftar 2-4 poin ringkas skill yang sudah match atau melebihi ekspektasi"),
  kekurangan: z.array(z.string()).describe("Daftar 2-4 poin ringkas skill yang masih kurang dan menjadi area pengembangan"),
  catatan_singkat: z.string().describe("Satu kalimat motivasi/catatan ringkas yang personal berdasarkan hasil gap"),
});

export async function POST(request: Request) {
  if (!isDevCheckoutPreviewEnabled()) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');
    const host = request.headers.get('host');
    const isAllowedOrigin = (origin && host && origin.includes(host)) || (referer && host && referer.includes(host));
    if (!isAllowedOrigin && (origin || referer)) {
      return NextResponse.json({ error: 'Forbidden Origin' }, { status: 403 });
    }

    const validationResult = RequestSchema.safeParse(await request.json().catch(() => null));
    if (!validationResult.success) {
      return NextResponse.json({ error: 'Bad Request', details: validationResult.error.format() }, { status: 400 });
    }

    const { assessmentId } = validationResult.data;
    const assessment = await db.query.assessmentResults.findFirst({
      where: and(eq(assessmentResults.id, assessmentId), eq(assessmentResults.userId, session.user.id)),
    });
    if (!assessment) {
      return NextResponse.json({ error: 'Asesmen tidak ditemukan.' }, { status: 404 });
    }

    const hasPreview = await hasDevPreviewAccess(session.user.id, assessmentId, 'skill_gap_report');
    if (!hasPreview) {
      return NextResponse.json(
        { error: 'Pratinjau simulasi Laporan Skill Gap Mendalam tidak aktif.' },
        { status: 403 }
      );
    }

    const profile = findCareerProfile(assessment.careerSlug || assessment.selectedCareer || '');
    if (!profile) {
      return NextResponse.json({ error: 'Karier belum dipilih.' }, { status: 400 });
    }

    const skillGapData = getSkillGapData(profile, (assessment.skillRatings as Record<string, number>) || {});
    if (!skillGapData.length) {
      return NextResponse.json({ error: 'Data skill belum tersedia.' }, { status: 400 });
    }

    if (!checkRateLimit(`dev-preview:${session.user.id}`, 15, 60000)) {
      return NextResponse.json({ error: 'Too Many Requests' }, { status: 429 });
    }

    const roleName = profile.title;
    const gapSummary = skillGapData
      .map((gap) => `${gap.name}: User Level ${gap.current}, Required Level ${gap.required}`)
      .join(', ');

    const systemPrompt = `You are an expert career counselor. Analyze the user's skill levels against the required skills for the role of "${roleName}".
IMPORTANT: Write all content in Indonesian (Bahasa Indonesia).
The data is based on the selected role profile (profil role yang kamu pilih).
Create a balanced and highly personalized skill gap reasoning based exactly on the provided gap summary.
If a user is lacking in some skills, explicitly connect that to the idea that these can be developed through a structured learning roadmap.`;

    const userPrompt = `ROLE: ${roleName}
SKILL GAP DATA: ${gapSummary}

Berikan analisis terstruktur menggunakan Bahasa Indonesia yang profesional dan memotivasi.`;

    let object;
    let engineUsed = 'gemini-3.8-flash';

    try {
      if (process.env.GEMINI_API_KEY) {
        const result = await generateObject({
          model: google('gemini-3.8-flash'),
          schema: GapInsightSchema,
          system: systemPrompt,
          prompt: userPrompt,
          temperature: 0.5,
          maxRetries: 0,
          abortSignal: AbortSignal.timeout(15000),
        });
        object = result.object;
      } else {
        throw new Error('GEMINI_API_KEY missing');
      }
    } catch {
      try {
        if (process.env.GEMINI_API_KEY) {
          const liteResult = await generateObject({
            model: google('gemini-3.5-flash-lite'),
            schema: GapInsightSchema,
            system: systemPrompt,
            prompt: userPrompt,
            temperature: 0.5,
            maxRetries: 0,
            abortSignal: AbortSignal.timeout(15000),
          });
          object = liteResult.object;
          engineUsed = 'gemini-3.5-flash-lite';
        } else {
          throw new Error('GEMINI_API_KEY missing');
        }
      } catch {
        const matching = skillGapData
          .filter((s) => s.current >= s.required)
          .map((s) => `Pemahaman kompetensi pada ${s.name} sudah memenuhi standar yang diharapkan.`);
        const gaps = skillGapData
          .filter((s) => s.current < s.required)
          .map((s) => `Perlu peningkatan pada ${s.name} (level saat ini: ${s.current} dari target ${s.required}).`);

        object = {
          basis_penilaian: 'Berdasarkan profil role yang kamu pilih',
          kesesuaian: matching.length > 0 ? matching.slice(0, 3) : [`Fondasi awal yang baik untuk memulai pemahaman peran ${roleName}.`],
          kekurangan: gaps.length > 0 ? gaps.slice(0, 3) : [`Pertajam keterampilan teknis melalui pengerjaan proyek studi kasus nyata.`],
          catatan_singkat: `Tingkatkan kompetensimu secara terarah melalui modul-modul roadmap ${roleName} yang telah dirancang.`,
        };
        engineUsed = 'structured-heuristic';
      }
    }

    return NextResponse.json(
      {
        isSimulatedPreview: true,
        careerSlug: profile.id,
        ai_engine_used: engineUsed,
        ...object,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Dev preview gap analysis error:', error);
    return NextResponse.json(
      { error: 'Gagal menghasilkan analisis pratinjau skill gap' },
      { status: 500 }
    );
  }
}
