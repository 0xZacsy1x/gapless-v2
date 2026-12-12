"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import BentoEcosystemTour from "@/components/landing/BentoEcosystemTour";
import Footer from "@/components/Footer";
import { PRELOADER_ENABLED, Preloader, whenPreloaderDone } from "@/components/preloader/Preloader";
import { InitialSurveyModal } from "@/components/InitialSurveyModal";
import { SURVEY_QUIZ_TYPES, type SurveyQuizType } from "@/lib/initial-survey";
import {
  dismissInitialSurvey,
  isInitialSurveyDismissed,
  rememberCompletedSurvey,
} from "@/lib/initial-survey-client";

const DEFAULT_SURVEY_QUIZ_TYPE: SurveyQuizType = "belum_tahu_minat";

function isSurveyQuizType(value: unknown): value is SurveyQuizType {
  return typeof value === "string" && (SURVEY_QUIZ_TYPES as readonly string[]).includes(value);
}

interface SurveyStatusResponse {
  completed?: boolean;
  quizType?: string | null;
  responseId?: string | null;
  draftQuizType?: string | null;
}

export function HomePageClient() {
  const [isSurveyOpen, setIsSurveyOpen] = useState(false);
  const [surveyQuizType, setSurveyQuizType] = useState<SurveyQuizType>(DEFAULT_SURVEY_QUIZ_TYPE);
  const [showSavedNotice, setShowSavedNotice] = useState(false);
  const heroCtaRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function checkSurveyStatus() {
      if (isInitialSurveyDismissed()) return;

      try {
        const res = await fetch("/api/survey", { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json().catch(() => null)) as SurveyStatusResponse | null;
        if (cancelled || !body) return;

        if (body.completed) {
          if (isSurveyQuizType(body.quizType) && body.responseId) {
            rememberCompletedSurvey(body.quizType, body.responseId);
          }
          return;
        }

        if (isInitialSurveyDismissed()) return;

        const draftQuizType = isSurveyQuizType(body.draftQuizType)
          ? body.draftQuizType
          : DEFAULT_SURVEY_QUIZ_TYPE;
        setSurveyQuizType(draftQuizType);
        setIsSurveyOpen(true);
      } catch {
        // Status tidak diketahui: jangan tampilkan modal agar responden yang sudah selesai tidak terganggu.
      }
    }

    if (!PRELOADER_ENABLED) {
      void checkSurveyStatus();
      return () => {
        cancelled = true;
      };
    }

    const stopWaiting = whenPreloaderDone(() => {
      void checkSurveyStatus();
    });

    return () => {
      cancelled = true;
      stopWaiting();
    };
  }, []);

  useEffect(() => {
    if (!showSavedNotice) return;
    const timeout = window.setTimeout(() => setShowSavedNotice(false), 4000);
    return () => window.clearTimeout(timeout);
  }, [showSavedNotice]);

  const focusHeroCta = useCallback(() => {
    window.requestAnimationFrame(() => heroCtaRef.current?.focus());
  }, []);

  const handleSurveyClose = useCallback(() => {
    dismissInitialSurvey();
    setIsSurveyOpen(false);
    focusHeroCta();
  }, [focusHeroCta]);

  const handleSurveyComplete = useCallback(() => {
    setIsSurveyOpen(false);
    setShowSavedNotice(true);
    focusHeroCta();
  }, [focusHeroCta]);

  return (
    <div className="w-full min-h-screen selection:bg-brand-primary/10 flex flex-col items-center overflow-x-hidden bg-white text-slate-900 font-sans">
      {/* Preloader: overlay ter-render dari HTML awal, dibuka setelah aset siap */}
      <Preloader />

      {/* Shared Navigation Component */}
      <div data-preloader-reveal className="w-full">
        <Navbar />
      </div>

      {/* Hero Section — 2 Columns with Left Content & Right Upward-Sliding Animated Demo */}
      <HeroSection primaryCtaRef={heroCtaRef} />

      {/* Bento Grid Features — "Ekosistem Karir Terpadu" (Generous Bottom Spacing) */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-8 pb-14 md:pt-10 md:pb-24 lg:pt-12 lg:pb-28 space-y-5 md:space-y-6 border-t border-blue-50/70">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-[10.5px] font-mono font-bold text-brand-primary tracking-widest uppercase">
            FITUR UTAMA · ARSITEKTUR EKOSISTEM
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-slate-900 font-sans">
            Ekosistem Karir Terpadu
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-normal">
            Kurikulum 4 fase terstruktur, simulasi tantangan harian, dan verifikasi portofolio industri.
          </p>
        </div>

        {/* Interactive Bento Ecosystem Grid with Auto-Cycling Tour Animation */}
        <BentoEcosystemTour />
      </section>

      {/* Comprehensive Information & Navigation Footer */}
      <Footer />

      {isSurveyOpen && (
        <InitialSurveyModal
          open
          quizType={surveyQuizType}
          onClose={handleSurveyClose}
          onComplete={handleSurveyComplete}
        />
      )}

      {showSavedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="survey-dialog-enter fixed bottom-4 left-4 right-4 z-[90] rounded-xl border border-done-tint-bd bg-done-tint px-4 py-3 text-sm text-done-ink shadow-lg sm:bottom-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-sm"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 font-medium">
              Jawaban survei tersimpan. Kamu bisa lanjut menjelajah Gapless.
            </p>
            <button
              type="button"
              onClick={() => setShowSavedNotice(false)}
              aria-label="Tutup notifikasi"
              className="-m-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-done-tint-bd focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              <X aria-hidden="true" size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default HomePageClient;
