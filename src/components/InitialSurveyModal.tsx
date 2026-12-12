'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ChevronLeft, Loader2, X } from 'lucide-react';
import {
  INITIAL_SURVEY_STEP_COUNT,
  INITIAL_SURVEY_STEPS,
  type InitialSurveyDraftAnswers,
  type SurveyResponseDTO,
  validateSurveyStepKey,
} from '@/lib/initial-survey';
import {
  clearInitialSurveyDraft,
  getCompletedSurveyResponseId,
  loadInitialSurveyDraft,
  rememberCompletedSurvey,
  saveInitialSurveyDraft,
} from '@/lib/initial-survey-client';

interface InitialSurveyModalProps {
  open: boolean;
  quizType: string;
  onClose: () => void;
  onComplete: (responseId: string) => void;
}

export function InitialSurveyModal({
  open,
  quizType,
  onClose,
  onComplete,
}: InitialSurveyModalProps) {
  const [responseId, setResponseId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<InitialSurveyDraftAnswers>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const submittingRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  const handleClose = useCallback(() => {
    if (submittingRef.current) return;
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadSurvey() {
      try {
        const res = await fetch('/api/survey', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quizType,
            responseId: getCompletedSurveyResponseId(quizType) ?? undefined,
          }),
        });
        const body: unknown = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) throw new Error('request failed');

        const response = (body as { response?: SurveyResponseDTO } | null)?.response;
        if (!response) throw new Error('missing response');

        if (response.status === 'completed') {
          clearInitialSurveyDraft(quizType);
          rememberCompletedSurvey(quizType, response.id);
          onCompleteRef.current(response.id);
          return;
        }

        const local = loadInitialSurveyDraft(quizType);
        const useLocal = Boolean(local && local.responseId === response.id);
        const mergedAnswers = useLocal
          ? { ...response.answers, ...local!.answers }
          : response.answers;
        const stepNumber = useLocal ? local!.currentStep : response.currentStep;

        setResponseId(response.id);
        setAnswers(mergedAnswers);
        setStep(Math.min(INITIAL_SURVEY_STEP_COUNT - 1, Math.max(0, stepNumber - 1)));
      } catch {
        if (!cancelled) setLoadError('Gagal memuat survei. Periksa koneksi lalu coba lagi.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSurvey();
    return () => {
      cancelled = true;
    };
  }, [open, quizType, loadAttempt]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const root = dialogRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null || element === document.activeElement);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, handleClose]);

  useEffect(() => {
    if (!open || loading || loadError) return;
    headingRef.current?.focus({ preventScroll: true });
  }, [open, loading, loadError, step]);

  useEffect(() => {
    if (!responseId) return;
    saveInitialSurveyDraft(quizType, {
      responseId,
      currentStep: step + 1,
      answers,
    });
  }, [answers, quizType, responseId, step]);

  if (!open) return null;

  const stepDefinition = INITIAL_SURVEY_STEPS[step];
  const currentValue = answers[stepDefinition.key] as string | undefined;
  const other = stepDefinition.other;
  const otherValue = other ? ((answers[other.field] as string | null | undefined) ?? '') : '';
  const stepValid = validateSurveyStepKey(stepDefinition.key, answers);
  const isLastStep = step === INITIAL_SURVEY_STEP_COUNT - 1;

  function selectOption(value: string) {
    setSubmitError(null);
    setAnswers((previous) => {
      const next = { ...previous, [stepDefinition.key]: value } as InitialSurveyDraftAnswers;
      if (stepDefinition.other && value !== 'other') {
        next[stepDefinition.other.field] = null;
      }
      return next;
    });
  }

  function updateOtherText(value: string) {
    if (!other) return;
    setSubmitError(null);
    setAnswers((previous) => ({ ...previous, [other.field]: value }));
  }

  function persistDraft(nextStep: number) {
    if (!responseId) return;
    saveInitialSurveyDraft(quizType, {
      responseId,
      currentStep: nextStep + 1,
      answers,
    });
    void fetch(`/api/survey/${responseId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentStep: nextStep + 1, answers }),
    }).catch(() => {
      // Server draft bersifat best-effort; draft lokal dan validasi final tetap menjaga jawaban.
    });
  }

  function handleNext() {
    if (!stepValid || submitting) return;
    if (!isLastStep) {
      const nextStep = step + 1;
      setStep(nextStep);
      persistDraft(nextStep);
      return;
    }
    void completeSurvey();
  }

  function handleBack() {
    if (step === 0 || submitting) return;
    const nextStep = step - 1;
    setStep(nextStep);
    persistDraft(nextStep);
  }

  async function completeSurvey() {
    if (!responseId || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/survey/${responseId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(answers),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error('request failed');
      }
      const completedId = (body as { response?: SurveyResponseDTO } | null)?.response?.id ?? responseId;
      clearInitialSurveyDraft(quizType);
      rememberCompletedSurvey(quizType, completedId);
      onComplete(completedId);
    } catch {
      setSubmitError('Gagal menyimpan jawaban. Jawabanmu tetap aman — coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  const dialog = (
    <div
      className="survey-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center bg-ink/25 p-3 backdrop-blur-[7px] sm:p-4"
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="initial-survey-title"
        aria-describedby={step === 0 ? 'initial-survey-intro' : undefined}
        className="survey-dialog-enter flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border border-border bg-surface-panel shadow-xl sm:max-h-[calc(100dvh-2rem)]"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-border-hair px-5 py-4 sm:px-8 sm:py-5">
          {step > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              aria-label="Kembali ke pertanyaan sebelumnya"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-panel text-ink-body transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-50"
            >
              <ChevronLeft aria-hidden="true" size={18} />
            </button>
          ) : (
            <span className="h-11 w-11 shrink-0" aria-hidden="true" />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-showcase-mono text-[11px] font-bold uppercase tracking-[0.09em] text-ink-muted">
                {step + 1} dari {INITIAL_SURVEY_STEP_COUNT}
              </span>
              <span className="truncate font-showcase-mono text-[11px] font-bold uppercase tracking-[0.09em] text-ink-muted">
                {stepDefinition.category}
              </span>
            </div>
            <div className="progress-track mt-2" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: `${((step + 1) / INITIAL_SURVEY_STEP_COUNT) * 100}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Tutup survei"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-50"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          {loading && (
            <div className="flex min-h-[240px] items-center justify-center gap-2 text-sm text-ink-body" role="status">
              <Loader2 aria-hidden="true" size={16} className="animate-spin" />
              <span>Menyiapkan survei…</span>
            </div>
          )}

          {!loading && loadError && (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-ink-body" role="alert">{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setLoadError(null);
                  setLoadAttempt((attempt) => attempt + 1);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface-panel px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                Coba lagi
              </button>
            </div>
          )}

          {!loading && !loadError && (
            <div>
              {step === 0 && (
                <div id="initial-survey-intro" className="mb-5">
                  <h2 className="font-showcase text-xl font-bold tracking-tight text-ink sm:text-2xl">
                    Kenalan dulu, yuk!
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-ink-body">
                    Jawab 6 pertanyaan singkat untuk membantu kami memahami kebutuhanmu. Kurang dari 1 menit.
                  </p>
                </div>
              )}

              <h2
                id="initial-survey-title"
                ref={headingRef}
                tabIndex={-1}
                className="font-showcase text-xl font-bold leading-snug tracking-tight text-ink outline-none sm:text-2xl"
              >
                {stepDefinition.question}
              </h2>

              <div
                role="radiogroup"
                aria-labelledby="initial-survey-title"
                className="mt-5 space-y-2.5"
              >
                {stepDefinition.options.map((option) => {
                  const checked = currentValue === option.value;
                  const optionIsOther = stepDefinition.other?.field !== undefined && option.value === 'other';
                  return (
                    <div key={option.value}>
                      <label
                        className={`flex min-h-12 w-full cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue ${
                          checked
                            ? 'border-blue bg-blue-tint'
                            : 'border-border bg-surface-panel hover:border-blue-tint-bd hover:bg-blue-tint/40'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`initial-survey-${stepDefinition.key}`}
                          value={option.value}
                          checked={checked}
                          onChange={() => selectOption(option.value)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                        />
                        <span className="text-base leading-6 text-ink-body">{option.label}</span>
                      </label>

                      {optionIsOther && checked && other && (
                        <div className="mt-2 rounded-xl border border-border bg-surface-muted p-3.5">
                          <label
                            htmlFor={`initial-survey-${other.field}`}
                            className="text-sm font-semibold text-ink-strong"
                          >
                            {other.label}
                          </label>
                          <input
                            id={`initial-survey-${other.field}`}
                            type="text"
                            value={otherValue}
                            onChange={(event) => updateOtherText(event.target.value)}
                            maxLength={other.maxLength}
                            aria-invalid={!otherValue.trim()}
                            aria-describedby={`initial-survey-${other.field}-help`}
                            className="mt-1.5 w-full rounded-lg border border-border bg-surface-panel px-3 py-2.5 text-base text-ink transition-colors focus:border-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                          />
                          <div
                            id={`initial-survey-${other.field}-help`}
                            className="mt-1 flex items-start justify-between gap-3 text-xs"
                          >
                            <span className="text-xs" style={{ color: otherValue.trim() ? 'var(--color-ink-muted)' : 'var(--color-status-danger)' }}>
                              {otherValue.trim() ? `Maksimal ${other.maxLength} karakter.` : 'Wajib diisi.'}
                            </span>
                            <span className="shrink-0 font-showcase-mono tabular-nums text-ink-muted">
                              {otherValue.length}/{other.maxLength}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {step === 0 && (
                <p className="mt-5 text-xs leading-5 text-ink-muted">
                  Jawaban ini disimpan untuk memahami profil dan kebutuhan pengguna Gapless. Jawaban survei tidak memengaruhi skor asesmen. Lihat{' '}
                  <Link
                    href="/privacy"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-blue underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                  >
                    Kebijakan Privasi
                  </Link>
                  .
                </p>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-border-hair bg-surface-panel px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-8">
          {submitError && (
            <p role="alert" className="mb-3 text-sm" style={{ color: 'var(--color-status-danger)' }}>
              {submitError}
            </p>
          )}
          <button
            type="button"
            onClick={handleNext}
            disabled={loading || Boolean(loadError) || submitting || !stepValid}
            aria-busy={submitting}
            className="btn-primary flex min-h-12 w-full items-center justify-center gap-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-50"
          >
            {submitting && <Loader2 aria-hidden="true" size={18} className="animate-spin" />}
            <span>{submitting ? 'Menyimpan jawaban…' : isLastStep ? 'Simpan jawaban' : 'Lanjut'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
