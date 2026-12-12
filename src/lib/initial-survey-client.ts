import type { InitialSurveyDraftAnswers } from '@/lib/initial-survey';

const DRAFT_PREFIX = 'gapless:initial-survey-draft:v1:';
const COMPLETED_PREFIX = 'gapless:initial-survey-completed:v1:';
const DISMISSED_KEY = 'gapless:initial-survey-dismissed:v1';

export interface InitialSurveyLocalDraft {
  responseId: string;
  currentStep: number;
  answers: InitialSurveyDraftAnswers;
  savedAt: number;
}

function draftKey(quizType: string) {
  return `${DRAFT_PREFIX}${quizType}`;
}

function completedKey(quizType: string) {
  return `${COMPLETED_PREFIX}${quizType}`;
}

export function loadInitialSurveyDraft(quizType: string): InitialSurveyLocalDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(draftKey(quizType));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as InitialSurveyLocalDraft;
    if (!parsed || typeof parsed.responseId !== 'string' || typeof parsed.currentStep !== 'number') return null;
    if (!parsed.answers || typeof parsed.answers !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveInitialSurveyDraft(
  quizType: string,
  draft: Omit<InitialSurveyLocalDraft, 'savedAt'>
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      draftKey(quizType),
      JSON.stringify({ ...draft, savedAt: Date.now() })
    );
  } catch {
    // Draft lokal bersifat best-effort; server tetap sumber utama.
  }
}

export function clearInitialSurveyDraft(quizType: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(draftKey(quizType));
  } catch {
    // ignore
  }
}

export function rememberCompletedSurvey(quizType: string, responseId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(completedKey(quizType), responseId);
  } catch {
    // ignore
  }
}

export function getCompletedSurveyResponseId(quizType: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = localStorage.getItem(completedKey(quizType));
    return value && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

export function clearCompletedSurveyResponseId(quizType: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(completedKey(quizType));
  } catch {
    // ignore
  }
}

export function isInitialSurveyDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInitialSurvey(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(DISMISSED_KEY, '1');
  } catch {
    // Preferensi sesi bersifat best-effort; kegagalan storage tidak boleh memblokir halaman.
  }
}
