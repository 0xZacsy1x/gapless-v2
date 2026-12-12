import { z } from 'zod';

export const RESULT_FEEDBACK_VERSION = 1;
export const RESULT_FEEDBACK_TYPES = ['interest', 'skill_gap'] as const;
export const RESULT_FEEDBACK_ACCESS_CONTEXTS = ['free_preview', 'paid_report', 'dev_preview'] as const;

export type ResultFeedbackType = (typeof RESULT_FEEDBACK_TYPES)[number];
export type ResultFeedbackAccessContext = (typeof RESULT_FEEDBACK_ACCESS_CONTEXTS)[number];

export interface ResultFeedbackReasonOption {
  id: string;
  label: string;
}

const INTEREST_REASONS: ResultFeedbackReasonOption[] = [
  { id: 'too_generic', label: 'Gambaran dirinya terlalu umum' },
  { id: 'does_not_reflect_work_style', label: 'Nggak menggambarkan caraku bekerja' },
  { id: 'career_field_mismatch', label: 'Bidang yang disarankan nggak sesuai minatku' },
  { id: 'does_not_fit_type', label: 'Aku merasa nggak masuk ke tipe ini' },
  { id: 'other', label: 'Lainnya (isi sendiri)' },
];

const SKILL_GAP_REASONS: ResultFeedbackReasonOption[] = [
  { id: 'skills_already_mastered', label: 'Skill yang disebut sudah aku kuasai' },
  { id: 'skills_not_relevant', label: 'Skill yang disebut kurang relevan buat tujuanku' },
  { id: 'important_skills_missing', label: 'Ada skill penting yang nggak disebut' },
  { id: 'too_generic', label: 'Terlalu umum' },
  { id: 'other', label: 'Lainnya (isi sendiri)' },
];

export const RESULT_FEEDBACK_REASONS: Record<ResultFeedbackType, ResultFeedbackReasonOption[]> = {
  interest: INTEREST_REASONS,
  skill_gap: SKILL_GAP_REASONS,
};

export const RESULT_FEEDBACK_COPY: Record<
  ResultFeedbackType,
  { title: string; question: string; reasonsHeading: string; otherLabel: string }
> = {
  interest: {
    title: 'Bantu kami memperbaiki hasil asesmen',
    question: 'Seberapa sesuai hasil ini dengan dirimu?',
    reasonsHeading: 'Apa yang kurang sesuai?',
    otherLabel: 'Ceritakan bagian yang kurang sesuai',
  },
  skill_gap: {
    title: 'Bantu kami memperbaiki analisis skill gap',
    question: 'Seberapa sesuai skill yang disebut perlu dikembangkan dengan kondisimu sekarang?',
    reasonsHeading: 'Bagian mana yang kurang pas?',
    otherLabel: 'Ceritakan bagian yang kurang pas',
  },
};

export const RESULT_FEEDBACK_RATING_LABELS = {
  low: 'Nggak sesuai sama sekali',
  high: 'Sangat sesuai',
} as const;

export function getResultFeedbackReasonOptions(
  type: ResultFeedbackType,
  options?: { showCareerRecommendationReason?: boolean }
): ResultFeedbackReasonOption[] {
  const reasons = RESULT_FEEDBACK_REASONS[type];
  if (type === 'interest' && options?.showCareerRecommendationReason === false) {
    return reasons.filter((reason) => reason.id !== 'career_field_mismatch');
  }
  return reasons;
}

export const ResultFeedbackRequestSchema = z
  .object({
    assessmentType: z.enum(RESULT_FEEDBACK_TYPES),
    questionnaireVersion: z.literal(RESULT_FEEDBACK_VERSION),
    rating: z.number().int().min(1).max(6),
    reasons: z.array(z.string()).max(10).optional().default([]),
    otherText: z.string().max(500).nullable().optional(),
  })
  .strict();

export interface NormalizedResultFeedback {
  assessmentType: ResultFeedbackType;
  questionnaireVersion: typeof RESULT_FEEDBACK_VERSION;
  rating: number;
  reasons: string[];
  otherText: string | null;
}

export interface ResultFeedbackDTO {
  id: string;
  assessmentResultId: string;
  assessmentType: ResultFeedbackType;
  questionnaireVersion: number;
  assessmentVersion: string | null;
  rating: number;
  reasons: string[];
  otherText: string | null;
  accessContext: ResultFeedbackAccessContext;
  createdAt: string;
  updatedAt: string;
}

export type NormalizeResultFeedbackResult =
  | { ok: true; value: NormalizedResultFeedback }
  | { ok: false; error: string };

export function normalizeResultFeedbackInput(raw: unknown): NormalizeResultFeedbackResult {
  const parsed = ResultFeedbackRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: 'Masukan tidak valid.' };
  }

  const { assessmentType, questionnaireVersion, rating } = parsed.data;
  const allowedReasons = new Set(RESULT_FEEDBACK_REASONS[assessmentType].map((reason) => reason.id));
  const reasons = parsed.data.reasons ?? [];

  if (reasons.some((reason) => !allowedReasons.has(reason))) {
    return { ok: false, error: 'Alasan masukan tidak valid.' };
  }
  if (new Set(reasons).size !== reasons.length) {
    return { ok: false, error: 'Alasan masukan tidak boleh duplikat.' };
  }

  if (rating >= 4) {
    return {
      ok: true,
      value: {
        assessmentType,
        questionnaireVersion,
        rating,
        reasons: [],
        otherText: null,
      },
    };
  }

  const otherSelected = reasons.includes('other');
  const otherText = otherSelected ? (parsed.data.otherText ?? '').trim() || null : null;

  return {
    ok: true,
    value: {
      assessmentType,
      questionnaireVersion,
      rating,
      reasons,
      otherText,
    },
  };
}

export interface ResultFeedbackMergeRow {
  rating: number;
  reasons: string[];
  otherText: string | null;
  accessContext: ResultFeedbackAccessContext;
  updatedAt: Date;
}

/** Keep the most recently edited answer when an anonymous result is linked. */
export function mergeFeedbackOnOwnerLink(
  existing: ResultFeedbackMergeRow,
  incoming: ResultFeedbackMergeRow
): ResultFeedbackMergeRow {
  return incoming.updatedAt.getTime() > existing.updatedAt.getTime() ? incoming : existing;
}

export function isResultFeedbackType(value: unknown): value is ResultFeedbackType {
  return typeof value === 'string' && (RESULT_FEEDBACK_TYPES as readonly string[]).includes(value);
}
