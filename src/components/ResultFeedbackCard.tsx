'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import {
  RESULT_FEEDBACK_COPY,
  RESULT_FEEDBACK_RATING_LABELS,
  RESULT_FEEDBACK_VERSION,
  getResultFeedbackReasonOptions,
  type ResultFeedbackDTO,
  type ResultFeedbackType,
} from '@/lib/result-feedback';

interface ResultFeedbackCardProps {
  assessmentId: string;
  assessmentType: ResultFeedbackType;
  showCareerRecommendationReason?: boolean;
}

const RATINGS = [1, 2, 3, 4, 5, 6];

export function ResultFeedbackCard({
  assessmentId,
  assessmentType,
  showCareerRecommendationReason = true,
}: ResultFeedbackCardProps) {
  const copy = RESULT_FEEDBACK_COPY[assessmentType];
  const reasonOptions = getResultFeedbackReasonOptions(assessmentType, {
    showCareerRecommendationReason,
  });
  const groupId = `result-feedback-${assessmentType}-${assessmentId}`;
  const questionId = `${groupId}-question`;

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [saved, setSaved] = useState<ResultFeedbackDTO | null>(null);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [reasons, setReasons] = useState<string[]>([]);
  const [otherText, setOtherText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadFeedback() {
      setLoading(true);
      setLoadFailed(false);
      try {
        const res = await fetch(
          `/api/assessment/${assessmentId}/feedback?type=${assessmentType}`,
          { cache: 'no-store', signal: controller.signal }
        );
        const body = (await res.json().catch(() => null)) as { feedback?: ResultFeedbackDTO | null } | null;
        if (!active) return;

        if (!res.ok) throw new Error('request failed');
        const feedback = body?.feedback ?? null;
        setSaved(feedback);
        if (feedback) {
          setRating(feedback.rating);
          setReasons(feedback.reasons ?? []);
          setOtherText(feedback.otherText ?? '');
        } else {
          setRating(null);
          setReasons([]);
          setOtherText('');
        }
        setEditing(false);
      } catch (loadError) {
        if (!active || (loadError instanceof DOMException && loadError.name === 'AbortError')) return;
        setSaved(null);
        setLoadFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadFeedback();
    return () => {
      active = false;
      controller.abort();
    };
  }, [assessmentId, assessmentType, reloadVersion]);

  function resetFormToSaved() {
    setRating(saved?.rating ?? null);
    setReasons(saved?.reasons ?? []);
    setOtherText(saved?.otherText ?? '');
    setError(null);
  }

  function selectRating(value: number) {
    if (submitting) return;
    setRating(value);
    setError(null);
    if (value >= 4) {
      setReasons([]);
      setOtherText('');
    }
  }

  function toggleReason(reasonId: string) {
    if (submitting) return;
    const isSelected = reasons.includes(reasonId);
    const next = isSelected
      ? reasons.filter((reason) => reason !== reasonId)
      : [...reasons, reasonId];
    setReasons(next);
    if (reasonId === 'other' && isSelected) setOtherText('');
    setError(null);
  }

  async function submitFeedback() {
    if (rating === null || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    const payloadReasons = rating <= 3 ? reasons : [];
    const payloadOtherText =
      rating <= 3 && payloadReasons.includes('other') ? otherText.trim() || null : null;

    try {
      const res = await fetch(`/api/assessment/${assessmentId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessmentType,
          questionnaireVersion: RESULT_FEEDBACK_VERSION,
          rating,
          reasons: payloadReasons,
          otherText: payloadOtherText,
        }),
      });
      const body = (await res.json().catch(() => null)) as { feedback?: ResultFeedbackDTO } | null;
      if (!res.ok || !body?.feedback) throw new Error('request failed');

      setSaved(body.feedback);
      setRating(body.feedback.rating);
      setReasons(body.feedback.reasons ?? []);
      setOtherText(body.feedback.otherText ?? '');
      setEditing(false);
    } catch {
      setError('Masukan belum terkirim. Coba lagi, ya.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const showReasons = rating !== null && rating <= 3;
  const otherSelected = reasons.includes('other');

  return (
    <section className="w-full rounded-2xl border border-border bg-surface-panel p-5 sm:p-6">
      <p className="font-showcase-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
        {copy.title}
      </p>

      {loading ? (
        <div className="mt-3 flex items-center gap-2 text-sm text-ink-body" role="status">
          <Loader2 aria-hidden="true" size={16} className="animate-spin motion-reduce:animate-none" />
          <span>Memuat masukan…</span>
        </div>
      ) : loadFailed ? (
        <div className="mt-4" role="alert">
          <p className="text-sm text-ink-body">Masukan belum dapat dimuat.</p>
          <button type="button" onClick={() => setReloadVersion((value) => value + 1)} className="mt-3 min-h-11 rounded-lg border border-border bg-surface-panel px-5 text-sm font-semibold text-ink-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue">Coba lagi</button>
        </div>
      ) : saved && !editing ? (
        <div className="mt-3" role="status" aria-live="polite" aria-atomic="true">
          <div className="flex items-start gap-2">
            <CheckCircle2 aria-hidden="true" size={20} className="mt-1 shrink-0 text-done-ink" />
            <p className="text-sm leading-6 text-ink-strong">
              Makasih! Masukanmu membantu kami memperbaiki Gapless.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetFormToSaved();
              setEditing(true);
            }}
            className="mt-2 min-h-11 text-sm font-semibold text-blue underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            Ubah masukan
          </button>
        </div>
      ) : (
        <>
          <p id={questionId} className="mt-2 font-showcase text-xl font-bold leading-snug text-ink">
            {copy.question}
          </p>

          <div
            role="radiogroup"
            aria-labelledby={questionId}
            className="mt-3 grid grid-cols-6 gap-2"
          >
            {RATINGS.map((value) => (
              <label key={value} className="block min-w-0">
                <input
                  type="radio"
                  name={`${groupId}-rating`}
                  value={value}
                  checked={rating === value}
                  onChange={() => selectRating(value)}
                  disabled={submitting}
                  className="peer sr-only"
                />
                <span className="flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface-panel font-showcase-mono text-sm font-semibold text-ink-strong transition-colors motion-reduce:transition-none hover:border-blue-tint-bd hover:bg-blue-tint peer-checked:border-blue peer-checked:bg-blue-tint peer-checked:font-bold peer-checked:text-blue-deep peer-checked:ring-1 peer-checked:ring-blue peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                  {value}
                </span>
              </label>
            ))}
          </div>

          <div className="mt-2 flex items-start justify-between gap-3 font-showcase-mono text-xs text-ink-muted">
            <span>1 · {RESULT_FEEDBACK_RATING_LABELS.low}</span>
            <span className="text-right">6 · {RESULT_FEEDBACK_RATING_LABELS.high}</span>
          </div>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
              showReasons ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
            aria-hidden={!showReasons}
          >
            <div className="overflow-hidden">
              <fieldset className="mt-4" disabled={submitting || !showReasons}>
                <legend className="text-sm font-semibold text-ink">{copy.reasonsHeading}</legend>
                <p className="mt-1 text-xs text-ink-muted">Opsional. Boleh pilih lebih dari satu.</p>

                <div className="mt-2 space-y-2">
                  {reasonOptions.map((reason) => (
                    <label
                      key={reason.id}
                      className="flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border border-border bg-surface-panel px-3 py-3 transition-colors motion-reduce:transition-none hover:border-blue-tint-bd hover:bg-blue-tint"
                    >
                      <input
                        type="checkbox"
                        checked={reasons.includes(reason.id)}
                        onChange={() => toggleReason(reason.id)}
                        disabled={submitting}
                        className="mt-1 h-4 w-4 shrink-0 accent-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                      />
                      <span className="text-sm leading-5 text-ink-body">{reason.label}</span>
                    </label>
                  ))}
                </div>

                {otherSelected && (
                  <div className="mt-3 rounded-lg border border-border bg-surface-panel p-3">
                    <label htmlFor={`${groupId}-other`} className="text-sm font-semibold text-ink-strong">
                      {copy.otherLabel}
                    </label>
                    <input
                      id={`${groupId}-other`}
                      type="text"
                      value={otherText}
                      onChange={(event) => {
                        setOtherText(event.target.value);
                        setError(null);
                      }}
                      maxLength={500}
                      disabled={submitting}
                      className="mt-2 w-full rounded-lg border border-border bg-surface-panel px-3 py-3 text-sm text-ink transition-colors motion-reduce:transition-none focus:border-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-50"
                    />
                    <div className="mt-1 text-right font-showcase-mono text-xs tabular-nums text-ink-muted">
                      {otherText.length}/500
                    </div>
                  </div>
                )}
              </fieldset>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-sm text-ink-body">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void submitFeedback()}
              disabled={rating === null || submitting}
              aria-busy={submitting}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue px-5 py-3 text-sm font-semibold text-white hover:bg-blue-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-50"
            >
              {submitting && (
                <Loader2 aria-hidden="true" size={16} className="animate-spin motion-reduce:animate-none" />
              )}
              <span>{submitting ? 'Mengirim…' : editing ? 'Simpan perubahan' : 'Kirim masukan'}</span>
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  resetFormToSaved();
                  setEditing(false);
                }}
                disabled={submitting}
                className="min-h-11 rounded-lg border border-border bg-surface-panel px-4 text-sm font-semibold text-ink transition-colors motion-reduce:transition-none hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-50"
              >
                Batal
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
