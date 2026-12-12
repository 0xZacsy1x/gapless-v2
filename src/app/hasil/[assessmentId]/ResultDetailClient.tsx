"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import { Target, ArrowRight, Lock, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  CAREER_PROFILES,
  getSkillGapData,
  TRAIT_META,
  Trait,
  CareerProfile,
  getRecommendedCareers,
} from "@/data/gaplessData";
import { useGaplessContext } from "@/contexts/CareerContext";
import dynamic from "next/dynamic";
import { GapInsight } from "@/contexts/CareerContext";
import { SJTSoftSkillsCard } from "@/components/SJTSoftSkillsCard";
import { CareerIcon, TraitIcon } from "@/components/ui/AppIcons";
import type { ReportProductKey } from "@/lib/payment_service";
import Link from "next/link";
import { ResultFeedbackCard } from "@/components/ResultFeedbackCard";

function InterestResult({ dominantTrait, resultId }: { dominantTrait: string; resultId: string }) {
  const meta = TRAIT_META[dominantTrait as Trait];
  return (
    <section className="mb-8 border border-border-hair bg-surface-panel p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Hasil Asesmen Minat</p>
      <h1 className="mt-2 font-showcase text-3xl font-bold tracking-tight text-ink">{dominantTrait}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-body">{meta?.description}</p>
      <div className="mt-7 border-t border-border-hair pt-6">
        <h2 className="text-lg font-semibold text-ink">Rincian Trait</h2>
        <p className="mt-1 text-sm text-ink-body">Penjelasan hasil, skor, dan pola trait tersedia dalam analisis lengkap.</p>
        <div aria-hidden="true" className="mt-4 space-y-3 border border-border-hair bg-surface-muted p-4 blur-[3px] select-none">
          <div className="h-3 w-28 bg-border-hair" /><div className="h-2 w-3/4 bg-border-hair" />
          <div className="h-3 w-36 bg-border-hair" /><div className="h-2 w-1/2 bg-border-hair" />
        </div>
        <Link href={`/app/checkout?assessmentId=${resultId}&product=interest_analysis`} className="btn-press mt-5 inline-flex min-h-11 w-full max-w-full items-center justify-center bg-brand-primary px-5 py-3 text-center text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary active:scale-[0.97] sm:w-auto">
          Lihat Analisis Lengkap Hasil Asesmen Minat
        </Link>
      </div>
    </section>
  );
}

function SkillGapPreview({ resultId, summary }: { resultId: string; summary: { strengths: string[]; blindSpots: string[] } }) {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="border border-border-hair bg-surface-panel p-5"><h3 className="font-semibold text-ink">Kekuatan Utama</h3><p className="mt-2 text-sm leading-6 text-ink-body">{summary.strengths.length ? summary.strengths.join(', ') : 'Kemampuanmu masih berkembang secara merata.'}</p></section>
        <section className="border border-border-hair bg-surface-panel p-5"><h3 className="font-semibold text-ink">Blind Spots</h3><p className="mt-2 text-sm leading-6 text-ink-body">{summary.blindSpots.length ? summary.blindSpots.join(', ') : 'Belum ada area utama yang perlu diprioritaskan.'}</p></section>
      </div>
      <section className="mt-5 border border-blue-tint-bd bg-blue-tint p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div><h3 className="text-lg font-semibold text-ink">Laporan Skill Gap Mendalam</h3><p className="mt-1 max-w-xl text-sm leading-6 text-ink-body">Rincian Penguasaan Skill, perbandingan dengan target industri, radar lengkap, dan laporan PDF tersedia untuk hasil ini.</p></div>
          <Link href={`/app/checkout?assessmentId=${resultId}&product=skill_gap_report`} className="btn-press inline-flex min-h-11 w-full shrink-0 items-center justify-center bg-brand-primary px-5 py-3 text-center text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary active:scale-[0.97] sm:w-auto">Lihat Laporan Skill Gap Mendalam</Link>
        </div>
      </section>
      <Link href={`/roadmap?assessmentId=${resultId}`} className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary">Buka Roadmap Belajar <ArrowRight className="ml-2 h-4 w-4" /></Link>
    </>
  );
}

const ArchetypeReasoningBlock = dynamic(
  () => import("@/components/ArchetypeReasoningBlock").then((mod) => mod.ArchetypeReasoningBlock),
  {
    ssr: false,
    loading: () => (
      <div className="w-full bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm animate-pulse min-h-65 flex flex-col justify-between">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-slate-200" />
          <div className="space-y-2">
            <div className="h-5 w-48 bg-slate-200 rounded-md" />
            <div className="h-3 w-32 bg-slate-100 rounded-md" />
          </div>
        </div>
        <div className="h-40 w-full bg-slate-100/70 rounded-2xl flex items-center justify-center" />
      </div>
    ),
  }
);

const SkillReadinessCard = dynamic(
  () => import("@/components/SkillReadinessCard").then((mod) => mod.SkillReadinessCard),
  {
    ssr: false,
    loading: () => (
      <div className="w-full bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm animate-pulse min-h-60" />
    ),
  }
);

const AnalysisResultBlock = dynamic(
  () => import("@/components/AnalysisResultBlock").then((mod) => mod.AnalysisResultBlock),
  {
    ssr: false,
    loading: () => (
      <div className="w-full bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm animate-pulse min-h-105 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-6 w-56 bg-slate-200 rounded-md" />
            <div className="h-4 w-72 bg-slate-100 rounded-md" />
          </div>
          <div className="h-8 w-28 bg-slate-200 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="h-72 w-full bg-slate-100/70 rounded-2xl flex items-center justify-center" />
          <div className="space-y-4">
            <div className="h-4 w-full bg-slate-200 rounded" />
            <div className="h-4 w-5/6 bg-slate-200 rounded" />
            <div className="h-4 w-4/6 bg-slate-200 rounded" />
            <div className="h-10 w-40 bg-slate-200 rounded-xl mt-6" />
          </div>
        </div>
      </div>
    ),
  }
);

interface Props {
  resultId: string;
  selectedCareer?: string | null;
  skillRatings?: Record<string, number> | null;
  softSkillSummary: { strengths: string[]; blindSpots: string[] };
  hasSkillGapResult: boolean;
  hasInterestAnalysis: boolean;
  hasSkillGapReport: boolean;
  previewProducts?: ReportProductKey[];
  dominantTrait: string;
  quizType: string;
  traitScores?: Record<string, number>;
}

export function ResultDetailClient({
  resultId,
  selectedCareer,
  skillRatings,
  softSkillSummary,
  hasSkillGapResult,
  hasInterestAnalysis,
  hasSkillGapReport,
  previewProducts = [],
  dominantTrait,
  quizType,
  traitScores,
}: Props) {
  const isInterestPreview = previewProducts.includes("interest_analysis");
  const isSkillGapPreview = previewProducts.includes("skill_gap_report");
  const router = useRouter();
  const { selectCareer, setCurrentView, setQuizType, setCurrentAssessmentId } = useGaplessContext();

  const [gapInsight, setGapInsight] = useState<GapInsight | null>(null);
  const isPurchased = hasSkillGapReport;
  const [isLoadingGapAi, setIsLoadingGapAi] = useState(false);
  const [chartReady, setChartReady] = useState(false);
  const [selectingCareerId, setSelectingCareerId] = useState<string | null>(null);

  // Find career profile if career is selected
  const careerProfile = useMemo(() => {
    if (!selectedCareer) return null;
    return CAREER_PROFILES.find((c) => c.title.toLowerCase() === selectedCareer.toLowerCase() || c.id === selectedCareer) || null;
  }, [selectedCareer]);

  // Compute skill gap data
  const skillGapData = useMemo(() => {
    if (!careerProfile || !skillRatings) return [];
    return getSkillGapData(careerProfile, skillRatings);
  }, [careerProfile, skillRatings]);

  // Build radar data
  const radarData = useMemo(() => {
    return skillGapData.map((s) => ({
      name: s.name.split(" ").slice(0, 2).join(" "),
      required: s.required,
      current: s.current,
    }));
  }, [skillGapData]);

  const traitMetaColor = useMemo(() => {
    if (!careerProfile) {
      return TRAIT_META[dominantTrait as Trait]?.color || "#3b82f6";
    }
    return TRAIT_META[careerProfile.trait as Trait]?.color || "#3b82f6";
  }, [careerProfile, dominantTrait]);

  // Recommended careers for this dominant trait
  const recommendedCareers = useMemo(() => {
    return getRecommendedCareers((dominantTrait as Trait) || "The Thinker");
  }, [dominantTrait]);

  useEffect(() => {
    const t = setTimeout(() => setChartReady(true), 300);
    return () => clearTimeout(t);
  }, []);

  const fetchInsight = useCallback(async () => {
    if (!hasSkillGapReport || !careerProfile || !skillGapData.length) return;

    setIsLoadingGapAi(true);
    try {
      const endpoint = isSkillGapPreview
        ? "/api/dev/checkout-preview/analyze-gap"
        : "/api/analyze-gap";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentId: resultId,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setGapInsight(data);
      }
    } catch (err) {
      console.error("Failed to fetch gap insight", err);
    } finally {
      setIsLoadingGapAi(false);
    }
  }, [careerProfile, skillGapData, resultId, hasSkillGapReport, isSkillGapPreview]);

  useEffect(() => {
    const timeout = window.setTimeout(() => { void fetchInsight(); }, 0);
    return () => window.clearTimeout(timeout);
  }, [fetchInsight]);

  const isValidationPath = quizType === "sudah_tahu_minat";

  const handleSelectCareer = (career: CareerProfile) => {
    setSelectingCareerId(career.id);
    setCurrentAssessmentId(resultId);
    selectCareer(career, 'case-study');
    setQuizType("sudah_tahu_minat");
    setCurrentView("case-study");

    const roleSlug = career.id || career.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    try {
      localStorage.setItem('gapless:active_quiz_type', 'sudah_tahu_minat');
      localStorage.setItem('gapless:active_role_slug', roleSlug);
      localStorage.setItem('gapless:selected_career', JSON.stringify(career));
      localStorage.setItem('gapless:current_assessment_id', resultId);
    } catch {}

    router.push(`/assessment?quizType=sudah_tahu_minat&role=${encodeURIComponent(roleSlug)}&assessmentId=${encodeURIComponent(resultId)}`);
  };

  // ── Render Tampilan Jika Belum Memilih Karier Spesifik ──
  if (!careerProfile) {
    return (
      <>
      <div className="container mx-auto px-4 sm:px-6 py-8 max-w-6xl">
        {/* Archetype Reasoning Section */}
        <div className="mb-10">
          {hasInterestAnalysis ? <ArchetypeReasoningBlock
            dominantTrait={dominantTrait}
            traitScores={traitScores || {}}
            isPreviewMode={isInterestPreview}
            feedback={<ResultFeedbackCard assessmentId={resultId} assessmentType="interest" />}
          /> : <InterestResult dominantTrait={dominantTrait} resultId={resultId} />}
        </div>

        {/* CTA Banner: Pilih Karier untuk Lanjut */}
        <div className="mb-8 bg-slate-900 rounded-2xl p-6 sm:p-8 text-white border border-slate-800 relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-3 pl-2.5 border-l-2 border-[#0066FF]">
              <Target className="w-3.5 h-3.5 text-[#0066FF]" />
              <span>Langkah Selanjutnya: Validasi Karier</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-2 tracking-tight">
              Pilih Fokus Kariermu &amp; Lanjutkan Studi Kasus
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-5">
              Berdasarkan kepribadian <strong className="text-white font-bold">{dominantTrait}</strong>, kami telah menyaring rekomendasi karier paling ideal untuk potensimu. Pilih salah satu karier di bawah untuk menyelesaikan tes studi kasus (10 soal) dan membuka analisis kesiapan skill serta roadmap belajar personalmu.
            </p>
            <a
              href="#rekomendasi-karier"
              className="inline-flex items-center gap-2 bg-[#0066FF] hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors"
            >
              <span>Pilih Karier untuk Lanjut</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Daftar Rekomendasi Karier */}
        <div id="rekomendasi-karier" className="mb-12 scroll-mt-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                <span>Rekomendasi Karier Terbaik</span>
                <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                  ({recommendedCareers.length} Pilihan)
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Karier dengan kecocokan tertinggi untuk profil kepribadian {dominantTrait}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommendedCareers.map((career, idx) => {
              const isFirst = idx === 0;
              const isSelected = selectingCareerId === career.id;

              return (
                <div
                  key={career.id}
                  className={`bg-white rounded-3xl p-6 sm:p-7 border transition-all duration-200 flex flex-col justify-between shadow-xs hover:shadow-md ${
                    isFirst ? "border-blue-300 ring-1 ring-blue-100" : "border-slate-200/90"
                  }`}
                >
                  <div className="flex flex-col">
                    {/* Header Baris: Badge Pilihan Teratas dalam Alur Dokumen */}
                    <div className="min-h-7 flex items-center mb-3">
                      {isFirst ? (
                        <span className="inline-flex items-center gap-1.5 bg-blue-50 text-brand-primary text-[10.5px] font-bold px-2 py-0.5 rounded-md border border-blue-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
                          Pilihan Teratas
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400 invisible select-none" aria-hidden="true">
                          Karier Rekomendasi
                        </span>
                      )}
                    </div>

                    {/* Baris Icon + Judul Karier & Gaji */}
                    <div className="flex items-start sm:items-center gap-3.5 mb-3.5">
                      <span className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100 shadow-xs shrink-0 flex items-center justify-center text-slate-800">
                        <CareerIcon careerId={career.id} name={career.icon} className="w-7 h-7 text-slate-800" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug break-words">
                          {career.title}
                        </h3>
                        <span className="block text-xs font-medium text-slate-500 mt-1 font-mono">
                          {career.salaryRange}
                        </span>
                      </div>
                    </div>

                    <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-4">
                      {career.description}
                    </p>

                    {/* Skill Preview */}
                    <div className="mb-6">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Kompetensi Kunci
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {career.skills.slice(0, 4).map((sk) => (
                          <span
                            key={sk.name}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200/60 font-medium"
                          >
                            {sk.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto pt-2">
                    <button
                    onClick={() => handleSelectCareer(career)}
                    disabled={selectingCareerId !== null}
                    className={`w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isFirst
                        ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg"
                        : "bg-slate-900 hover:bg-slate-800 text-white shadow-sm"
                    } disabled:opacity-60 disabled:cursor-not-allowed`}
                  >
                    {isSelected ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Membuka Studi Kasus...</span>
                      </>
                    ) : (
                      <>
                        <span>Pilih Karier Ini &amp; Lanjut Studi Kasus</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Placeholder Bagian Terkunci: Skill Gap & Roadmap */}
        <div className="bg-slate-100/70 border border-slate-200/80 rounded-3xl p-8 text-center max-w-2xl mx-auto shadow-xs">
          <div className="w-12 h-12 bg-white text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-slate-200/80 shadow-xs">
            <Lock className="w-5 h-5 text-slate-500" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">
            Analisis Radar Kompetensi &amp; Roadmap Belajar
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed mb-4">
            Grafik radar skill gap, evaluasi kesiapan kerja, dan kurikulum roadmap akan otomatis terbuka setelah kamu memilih salah satu rekomendasi karier di atas dan menyelesaikan 10 soal studi kasus industri.
          </p>
          <a
            href="#rekomendasi-karier"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            <span>Pilih salah satu karier di atas</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
      </>
    );
  }

  // ── Render Tampilan Normal (Karier Sudah Terpilih) ──
  return (
    <>
    <div className="container mx-auto px-4 sm:px-6 py-8 max-w-6xl">
      {/* Header Validasi Karier (Khusus Jalur Sudah Tahu Minat / Studi Kasus) */}
      {isValidationPath ? (
        <div className="mb-8 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0 shadow-xs relative">
                <Image
                  src={`/${careerProfile.trait}.png`}
                  alt={careerProfile.trait}
                  width={72}
                  height={72}
                  className="object-contain drop-shadow-sm"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-3 mb-2 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-slate-700 pl-2.5 border-l-2 border-brand-primary">
                    <Target className="w-3.5 h-3.5 text-brand-primary" strokeWidth={1.75} />
                    <span>Validasi Kompetensi Karier</span>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="flex items-center gap-1.5" style={{ color: traitMetaColor }}>
                    <TraitIcon trait={careerProfile.trait} className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Archetype: {careerProfile.trait}</span>
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <CareerIcon careerId={careerProfile.id} name={careerProfile.icon} className="w-7 h-7 text-slate-900 shrink-0" strokeWidth={1.75} />
                  <span>{careerProfile.title}</span>
                </h1>
                <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
                  Evaluasi kompetensi berbasis kuis studi kasus industri. Grafik radar dan analisis di bawah mengukur kesiapan skill kamu terhadap standar bursa kerja terkini.
                </p>
              </div>
            </div>

            <div className="flex flex-row md:flex-col items-center md:items-end justify-between border-t md:border-t-0 pt-4 md:pt-0 border-slate-100 gap-2 shrink-0">
              <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                Estimasi Gaji Industri
              </span>
              <span className="text-sm sm:text-base font-bold text-slate-900 bg-slate-50 md:bg-transparent px-3 py-1 md:p-0 rounded-lg">
                {careerProfile.salaryRange}
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Archetype Reasoning Section (Khusus Jalur Belum Tahu Minat) */
        <div className="mb-8">
          {hasInterestAnalysis ? <ArchetypeReasoningBlock
            dominantTrait={dominantTrait}
            traitScores={traitScores || {}}
            isPreviewMode={isInterestPreview}
            feedback={<ResultFeedbackCard assessmentId={resultId} assessmentType="interest" />}
          /> : <InterestResult dominantTrait={dominantTrait} resultId={resultId} />}
        </div>
      )}

      <h2 className="mb-5 font-showcase text-2xl font-bold tracking-tight text-ink sm:text-3xl">Analisis Skill Gap</h2>
      {!hasSkillGapReport ? <SkillGapPreview resultId={resultId} summary={softSkillSummary} /> : <>

      {/* Rincian kesiapan untuk pemilik Laporan Skill Gap Mendalam */}
      <div className="mb-8">
        <SkillReadinessCard
          career={careerProfile}
          skillRatings={skillRatings || {}}
          completedModulesCount={0}
          totalModulesCount={
            careerProfile.roadmap?.reduce((acc, p) => acc + (p.modules?.length || 0), 0) || 12
          }
          assessmentId={resultId}
          isPurchased={isPurchased}
          isPreviewMode={isSkillGapPreview}
          onUnlockClick={() => {
            const el = document.getElementById('laporan-eksekutif-section');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth' });
            }
          }}
        />
      </div>

      {/* SJT Soft Skills Evaluation Card (Khusus jika ada data 40 SJT) */}
      <SJTSoftSkillsCard
        skillRatings={skillRatings || {}}
        isPurchased={isPurchased}
        isPreviewMode={isSkillGapPreview}
        assessmentId={resultId}
        careerTitle={careerProfile?.title || selectedCareer || 'Target Karier'}
        onUnlockClick={() => {
          const el = document.getElementById('laporan-eksekutif-section');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      {/* Analysis Result (Radar + Gap Insight) */}
      <div id="laporan-eksekutif-section" className="scroll-mt-6">
        <AnalysisResultBlock
          radarData={radarData}
          traitMetaColor={traitMetaColor}
          chartReady={chartReady}
          isLoadingGapAi={isLoadingGapAi}
          gapInsight={gapInsight}
          isPurchased={isPurchased}
          isPreviewMode={isSkillGapPreview}
          careerName={careerProfile.title}
          assessmentId={resultId}
          roadmapHref={`/roadmap?assessmentId=${resultId}`}
        />
      </div>
      {hasSkillGapResult && <div className="mt-8"><ResultFeedbackCard assessmentId={resultId} assessmentType="skill_gap" /></div>}
      </>}
    </div>
    </>
  );
}
