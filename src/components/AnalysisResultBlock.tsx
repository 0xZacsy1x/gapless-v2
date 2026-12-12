'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Tooltip, Radar, Legend } from 'recharts';
import { Brain, CheckCircle2, AlertTriangle, Lock, Check, ArrowRight, FileText, Download, Loader2, ExternalLink } from 'lucide-react';
import { GapInsight } from '@/contexts/CareerContext';
import Link from 'next/link';
import { downloadBlobFile } from '@/lib/download-helper';

interface FreeSummary {
  matchingSkills: string[];
  developmentSkills: string[];
}

interface AnalysisResultBlockProps {
  radarData: Record<string, unknown>[];
  traitMetaColor: string;
  chartReady: boolean;
  isLoadingGapAi: boolean;
  gapInsight: GapInsight | null;
  isPurchased?: boolean;
  isPreviewMode?: boolean;
  freeSummary?: FreeSummary | null;
  careerName?: string;
  assessmentId?: string;
  onNext?: () => void;
  nextLabel?: string;
  roadmapHref?: string;
}

export function AnalysisResultBlock({
  radarData,
  traitMetaColor,
  chartReady,
  isLoadingGapAi,
  gapInsight,
  isPurchased = true,
  isPreviewMode = false,
  freeSummary,
  careerName = 'Target Karier',
  assessmentId,
  onNext,
  nextLabel = 'Buat Roadmap',
  roadmapHref,
}: AnalysisResultBlockProps) {
  const router = useRouter();
  const checkoutHref = assessmentId ? `/app/checkout?assessmentId=${assessmentId}&product=skill_gap_report` : '/results';
  const reportPageHref = isPreviewMode ? `/dev/report/${assessmentId}` : `/report/${assessmentId}`;

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!isPurchased) {
      router.push(checkoutHref);
      return;
    }

    if (!assessmentId) {
      window.print();
      return;
    }

    try {
      setIsDownloadingPdf(true);
      const pdfUrl = isPreviewMode
        ? `/api/dev/checkout-preview/report/${assessmentId}/pdf`
        : `/api/report/${assessmentId}/pdf`;
      const res = await fetch(pdfUrl);
      if (!res.ok) {
        throw new Error('Gagal mengunduh file PDF');
      }
      const blob = await res.blob();
      const filename = `Gapless-Laporan-${(careerName || 'Karier').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      downloadBlobFile(blob, filename);
    } catch (err) {
      console.error(err);
      window.open(reportPageHref, '_blank');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="w-full flex flex-col print:p-0">
      {/* Top Banner when purchased */}
      {/* Top Executive Document Bar (Refactored: Clean Neutral Surface, No AI Slop) */}
      {isPurchased ? (
        <div className="mb-6 p-5 sm:p-6 rounded-2xl bg-white border border-zinc-200/90 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 print:hidden">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-800 border border-zinc-200/80 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h4 className="font-bold text-zinc-900 text-sm tracking-tight">Laporan Skill Gap Mendalam</h4>
                {isPreviewMode ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-blue-tint-bd bg-blue-tint text-[11px] font-showcase-mono text-blue-deep font-semibold">
                    MODE SIMULASI — belum dibayar
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-[11px] font-mono text-emerald-800 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Hard &amp; Soft Skill Terpadu
                    </span>
                    <span className="text-[11px] font-mono font-medium text-zinc-400">
                      • Akses Terbuka
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                {isPreviewMode
                  ? <>Pratinjau dokumen konsultasi untuk <strong>{careerName}</strong> (mode simulasi lokal, belum dibayar).</>
                  : <>Satu dokumen konsultasi eksekutif siap diakses untuk <strong>{careerName}</strong> (mencakup evaluasi gap teknis, analisis 8 soft skill SJT, dan rencana aksi 30/60/90 hari).</>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-auto flex-wrap sm:flex-nowrap">
            {assessmentId && (
              <Link
                href={reportPageHref}
                target="_blank"
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors shrink-0 btn-press"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>{isPreviewMode ? 'Buka Pratinjau Dokumen' : 'Buka Dokumen'}</span>
                <ExternalLink className="w-3 h-3 text-zinc-400" />
              </Link>
            )}
            <button
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors shrink-0 cursor-pointer btn-press"
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="font-mono text-[11px]">Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Unduh PDF (11 Hal)</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Top Banner when NOT purchased */
        <div className="mb-6 p-5 sm:p-6 rounded-2xl bg-white border border-zinc-200/90 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 print:hidden">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200/80 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-amber-600" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h4 className="font-bold text-zinc-900 text-sm tracking-tight">Laporan Skill Gap Mendalam</h4>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Akses dokumen PDF formal lengkap: analisis gap mendalam AI, evaluasi 8 dimensi soft skill (SJT 40 skenario), dan panduan interview STAR Method untuk target karier <strong>{careerName}</strong>.
              </p>
            </div>
          </div>
          <Link
            href={checkoutHref}
            className="min-h-11 px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-secondary text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0 self-start lg:self-auto cursor-pointer btn-press"
          >
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Lihat Laporan Skill Gap Mendalam</span>
          </Link>
        </div>
      )}

      {/* Grid: Radar Chart (Terbuka) + Narasi AI (Terkunci jika belum beli) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full mb-8">
        {/* Kolom Kiri: Radar Chart (TERBUKA UNTUK SEMUA USER) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col items-center h-full relative overflow-hidden">
          <div className="flex items-center justify-between w-full mb-2">
            <h2 className="text-xl font-bold text-slate-900">Radar Perbandingan</h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Check className="w-3 h-3 text-emerald-600" /> Terbuka
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-6 self-start">
            Diperlukan (garis putus) vs. Level Kamu Saat Ini (isi)
          </p>

          <div className="relative w-full flex items-center justify-center min-h-[320px]">
            {/* Chart Area: Selalu Jelas Tanpa Blur */}
            <div
              className={`w-full transition-all duration-500 ease-out ${
                chartReady ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
              }`}
              style={{ maxWidth: 450, aspectRatio: '1' }}
            >
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="rgba(0,0,0,0.08)" />
                  <PolarAngleAxis
                    dataKey="name"
                    tick={{ fill: '#64748b', fontSize: 10, fontWeight: 500 }}
                  />
                  <PolarRadiusAxis angle={90} domain={[0, 3]} tick={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: 12,
                      color: '#1e293b',
                      fontSize: 12,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Radar
                    name="Diperlukan"
                    dataKey="required"
                    stroke="#ef4444"
                    strokeWidth={2}
                    strokeDasharray="6 3"
                    fill="transparent"
                  />
                  <Radar
                    name="Level Kamu"
                    dataKey="current"
                    stroke={traitMetaColor}
                    strokeWidth={2}
                    fill={traitMetaColor}
                    fillOpacity={0.4}
                  />
                  <Legend
                    wrapperStyle={{ paddingTop: '16px', fontSize: '11px' }}
                    iconType="circle"
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Narasi Analisis Kesenjangan AI */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-50 text-[#0066FF] border border-blue-100">
                  <Brain className="w-4 h-4 text-[#0066FF]" />
                </span>
                <h2 className="text-xl font-bold text-slate-900">Analisis Kesenjangan AI</h2>
              </div>
              {isPurchased ? (
                isPreviewMode ? (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-tint text-blue-deep border border-blue-tint-bd font-showcase-mono">
                    Pratinjau Simulasi
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Resmi Terbuka
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                  <Lock className="w-3 h-3 text-amber-600" /> Terkunci
                </span>
              )}
            </div>

            {/* Jika Terkunci: Tampilkan Ringkasan Teks Gratis & Callout Pembelian */}
            {!isPurchased && (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Berdasarkan evaluasi awal terhadap profil <strong>{careerName}</strong>:
                </p>

                {freeSummary?.matchingSkills && freeSummary.matchingSkills.length > 0 && (
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 mb-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Kompetensi yang Sudah Baik:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {freeSummary.matchingSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {freeSummary?.developmentSkills && freeSummary.developmentSkills.length > 0 && (
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Area Kesenjangan untuk Dikembangkan:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {freeSummary.developmentSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-amber-800 text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Callout Locked AI Narrative */}
                <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200 text-center relative overflow-hidden shadow-xs">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0066FF] flex items-center justify-center mx-auto mb-2 border border-blue-100 shadow-xs">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm mb-1">
                    Analisis Narasi AI &amp; PDF Terkunci
                  </h4>
                  <p className="text-xs text-slate-500 mb-4 max-w-sm mx-auto leading-relaxed">
                    Dapatkan analisis naratif personal AI, diagnosis mendalam per skill, evaluasi 8 soft skills, latihan mingguan, dan dokumen laporan resmi 11 halaman.
                  </p>
                  <Link
                    href={checkoutHref}
                    className="btn-press min-h-11 px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052cc] text-white text-xs font-semibold shadow-xs transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Lihat Laporan Skill Gap Mendalam
                  </Link>
                </div>
              </div>
            )}

            {/* Jika Terbuka (Purchased): Tampilkan Narasi AI Penuh */}
            {isPurchased && (
              <div className="space-y-4">
                {isLoadingGapAi ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                    <div className="h-16 bg-slate-100 rounded-xl"></div>
                    <div className="h-16 bg-slate-100 rounded-xl"></div>
                  </div>
                ) : gapInsight ? (
                  <div className="space-y-4 text-xs">
                    <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/80">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 mb-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Kompetensi Unggul &amp; Sesuai:
                      </div>
                      <ul className="space-y-1.5 text-emerald-950">
                        {gapInsight.kesesuaian.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-emerald-500 font-bold">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 mb-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        Area Fokus Pengembangan:
                      </div>
                      <ul className="space-y-1.5 text-amber-950">
                        {gapInsight.kekurangan.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-amber-500 font-bold">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {gapInsight.catatan_singkat && (
                      <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200/80 text-blue-950 leading-relaxed italic">
                        &quot;{gapInsight.catatan_singkat}&quot;
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Memuat analisis kesenjangan...</p>
                )}
              </div>
            )}
          </div>

          {/* Navigation Action Buttons (Hidden during Print) */}
          <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between print:hidden">
            {roadmapHref ? (
              <Link
                href={roadmapHref}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                Buka Roadmap Belajar
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : onNext ? (
              <button
                onClick={onNext}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                {nextLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

    </div>
  );
}
