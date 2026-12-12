import { z } from 'zod';

export const INITIAL_SURVEY_VERSION = 1;
export const INITIAL_SURVEY_STEP_COUNT = 6;

export const SURVEY_QUIZ_TYPES = ['belum_tahu_minat', 'sudah_tahu_minat'] as const;
export type SurveyQuizType = (typeof SURVEY_QUIZ_TYPES)[number];

export const SEMESTER_GROUPS = [
  'semester_1_2',
  'semester_3_4',
  'semester_5_6',
  'semester_7_plus',
  'fresh_graduate',
] as const;
export type SemesterGroup = (typeof SEMESTER_GROUPS)[number];

export const MAJOR_GROUPS = [
  'tech_computer_it',
  'economics_business_management',
  'social_law_communication',
  'education_language',
  'science_health',
  'arts_design',
  'other',
] as const;
export type MajorGroup = (typeof MAJOR_GROUPS)[number];

export const CAREER_CERTAINTIES = [
  'sure',
  'some_options_confused',
  'not_thought_about',
] as const;
export type CareerCertainty = (typeof CAREER_CERTAINTIES)[number];

export const WORK_READINESS_LEVELS = [
  'not_ready',
  'somewhat_ready',
  'fairly_ready',
  'very_ready',
] as const;
export type WorkReadiness = (typeof WORK_READINESS_LEVELS)[number];

export const NEAR_TERM_GOALS = [
  'find_career_fit',
  'prepare_internship_first_job',
  'improve_missing_skills',
  'gain_experience',
  'continue_studies',
  'not_sure_exploring',
  'other',
] as const;
export type NearTermGoal = (typeof NEAR_TERM_GOALS)[number];

export const WEEKLY_LEARNING_TIMES = [
  'hours_1_2',
  'hours_3_5',
  'hours_6_10',
  'more_than_10',
] as const;
export type WeeklyLearningTime = (typeof WEEKLY_LEARNING_TIMES)[number];

export type InitialSurveyStepKey =
  | 'semesterGroup'
  | 'majorGroup'
  | 'careerCertainty'
  | 'workReadiness'
  | 'nearTermGoal'
  | 'weeklyLearningTime';

export interface InitialSurveyAnswers {
  semesterGroup: SemesterGroup;
  majorGroup: MajorGroup;
  majorOther: string | null;
  careerCertainty: CareerCertainty;
  workReadiness: WorkReadiness;
  nearTermGoal: NearTermGoal;
  goalOther: string | null;
  weeklyLearningTime: WeeklyLearningTime;
}

export type InitialSurveyDraftAnswers = Partial<InitialSurveyAnswers>;

export interface SurveyResponseDTO {
  id: string;
  quizType: SurveyQuizType;
  status: 'draft' | 'completed';
  currentStep: number;
  answers: InitialSurveyDraftAnswers;
  startedAt: string | null;
  completedAt: string | null;
}

export interface InitialSurveyOption {
  value: string;
  label: string;
}

export interface InitialSurveyStep {
  key: InitialSurveyStepKey;
  category: string;
  question: string;
  options: InitialSurveyOption[];
  other?: {
    field: 'majorOther' | 'goalOther';
    label: string;
    maxLength: number;
  };
}

export const INITIAL_SURVEY_STEPS: InitialSurveyStep[] = [
  {
    key: 'semesterGroup',
    category: 'PROFIL',
    question: 'Saat ini kamu semester berapa?',
    options: [
      { value: 'semester_1_2', label: 'Semester 1–2' },
      { value: 'semester_3_4', label: 'Semester 3–4' },
      { value: 'semester_5_6', label: 'Semester 5–6' },
      { value: 'semester_7_plus', label: 'Semester 7 atau lebih' },
      { value: 'fresh_graduate', label: 'Fresh graduate / bukan mahasiswa' },
    ],
  },
  {
    key: 'majorGroup',
    category: 'PENDIDIKAN',
    question: 'Kamu dari jurusan apa?',
    options: [
      { value: 'tech_computer_it', label: 'Teknik / Komputer / IT' },
      { value: 'economics_business_management', label: 'Ekonomi / Bisnis / Manajemen' },
      { value: 'social_law_communication', label: 'Sosial / Hukum / Komunikasi' },
      { value: 'education_language', label: 'Pendidikan / Bahasa' },
      { value: 'science_health', label: 'Sains / Kesehatan' },
      { value: 'arts_design', label: 'Seni / Desain' },
      { value: 'other', label: 'Lainnya (isi sendiri)' },
    ],
    other: { field: 'majorOther', label: 'Jurusan kamu', maxLength: 100 },
  },
  {
    key: 'careerCertainty',
    category: 'ARAH KARIER',
    question: 'Kamu sudah tahu mau kerja di bidang apa nanti?',
    options: [
      { value: 'sure', label: 'Sudah yakin' },
      { value: 'some_options_confused', label: 'Punya beberapa pilihan, tapi masih bingung' },
      { value: 'not_thought_about', label: 'Belum kepikiran sama sekali' },
    ],
  },
  {
    key: 'workReadiness',
    category: 'KESIAPAN KERJA',
    question: 'Menurutmu, seberapa siap skill kamu saat ini untuk dunia kerja?',
    options: [
      { value: 'not_ready', label: 'Belum siap' },
      { value: 'somewhat_ready', label: 'Agak siap' },
      { value: 'fairly_ready', label: 'Cukup siap' },
      { value: 'very_ready', label: 'Siap banget' },
    ],
  },
  {
    key: 'nearTermGoal',
    category: 'TUJUAN',
    question: 'Apa tujuan utama kamu dalam waktu dekat?',
    options: [
      { value: 'find_career_fit', label: 'Nemuin bidang karier yang cocok' },
      { value: 'prepare_internship_first_job', label: 'Siap-siap cari magang atau kerja pertama' },
      { value: 'improve_missing_skills', label: 'Nambah skill yang masih kurang' },
      { value: 'gain_experience', label: 'Nambah pengalaman (lomba, organisasi, volunteer)' },
      { value: 'continue_studies', label: 'Lanjut kuliah / studi lanjut' },
      { value: 'not_sure_exploring', label: 'Belum tahu, lagi cari-cari' },
      { value: 'other', label: 'Lainnya (isi sendiri)' },
    ],
    other: { field: 'goalOther', label: 'Tujuan kamu', maxLength: 150 },
  },
  {
    key: 'weeklyLearningTime',
    category: 'WAKTU BELAJAR',
    question: 'Dalam seminggu, berapa jam waktu yang bisa kamu sisihkan untuk belajar skill baru?',
    options: [
      { value: 'hours_1_2', label: '1–2 jam per minggu' },
      { value: 'hours_3_5', label: '3–5 jam per minggu' },
      { value: 'hours_6_10', label: '6–10 jam per minggu' },
      { value: 'more_than_10', label: 'Lebih dari 10 jam per minggu' },
    ],
  },
];

const otherTextSchema = (max: number) => z.string().trim().max(max).nullable().optional();

export const InitialSurveyAnswersSchema = z
  .object({
    semesterGroup: z.enum(SEMESTER_GROUPS),
    majorGroup: z.enum(MAJOR_GROUPS),
    majorOther: otherTextSchema(100),
    careerCertainty: z.enum(CAREER_CERTAINTIES),
    workReadiness: z.enum(WORK_READINESS_LEVELS),
    nearTermGoal: z.enum(NEAR_TERM_GOALS),
    goalOther: otherTextSchema(150),
    weeklyLearningTime: z.enum(WEEKLY_LEARNING_TIMES),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.majorGroup === 'other' && !value.majorOther) {
      context.addIssue({
        code: 'custom',
        path: ['majorOther'],
        message: 'Jurusan kamu wajib diisi.',
      });
    }
    if (value.nearTermGoal === 'other' && !value.goalOther) {
      context.addIssue({
        code: 'custom',
        path: ['goalOther'],
        message: 'Tujuan kamu wajib diisi.',
      });
    }
  });

export const InitialSurveyDraftSchema = z
  .object({
    currentStep: z.number().int().min(1).max(INITIAL_SURVEY_STEP_COUNT).optional(),
    answers: z
      .object({
        semesterGroup: z.enum(SEMESTER_GROUPS).optional(),
        majorGroup: z.enum(MAJOR_GROUPS).optional(),
        majorOther: otherTextSchema(100),
        careerCertainty: z.enum(CAREER_CERTAINTIES).optional(),
        workReadiness: z.enum(WORK_READINESS_LEVELS).optional(),
        nearTermGoal: z.enum(NEAR_TERM_GOALS).optional(),
        goalOther: otherTextSchema(150),
        weeklyLearningTime: z.enum(WEEKLY_LEARNING_TIMES).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const InitialSurveyStartSchema = z
  .object({
    quizType: z.enum(SURVEY_QUIZ_TYPES).optional(),
    responseId: z.uuid().nullish(),
  })
  .strict();

export function normalizeSurveyAnswers(
  value: Omit<InitialSurveyAnswers, 'majorOther' | 'goalOther'> & {
    majorOther?: string | null;
    goalOther?: string | null;
  }
): InitialSurveyAnswers {
  return {
    ...value,
    majorOther: value.majorGroup === 'other' ? (value.majorOther ?? '').trim() : null,
    goalOther: value.nearTermGoal === 'other' ? (value.goalOther ?? '').trim() : null,
  };
}

export function normalizeSurveyDraftAnswers(value: InitialSurveyDraftAnswers): InitialSurveyDraftAnswers {
  const normalized: InitialSurveyDraftAnswers = { ...value };
  if (value.majorGroup !== undefined) {
    normalized.majorGroup = value.majorGroup;
    normalized.majorOther = value.majorGroup === 'other' ? (value.majorOther ?? '').trim() : null;
  } else if (value.majorOther !== undefined) {
    normalized.majorOther = value.majorOther?.trim() ?? null;
  }
  if (value.nearTermGoal !== undefined) {
    normalized.nearTermGoal = value.nearTermGoal;
    normalized.goalOther = value.nearTermGoal === 'other' ? (value.goalOther ?? '').trim() : null;
  } else if (value.goalOther !== undefined) {
    normalized.goalOther = value.goalOther?.trim() ?? null;
  }
  return normalized;
}

export function validateSurveyStepKey(key: InitialSurveyStepKey, answers: InitialSurveyDraftAnswers): boolean {
  const step = INITIAL_SURVEY_STEPS.find((item) => item.key === key);
  const selected = answers[key];
  if (!step || !selected) return false;
  if (!step.other) return true;
  if (selected !== 'other') return true;
  return Boolean(answers[step.other.field]?.trim());
}

export function validateSurveyStepAnswers(answers: InitialSurveyDraftAnswers): boolean {
  return INITIAL_SURVEY_STEPS.every((step) => validateSurveyStepKey(step.key, answers));
}

export function countAnsweredSurveyFields(answers: InitialSurveyDraftAnswers): number {
  return INITIAL_SURVEY_STEPS.reduce(
    (total, step) => total + (validateSurveyStepKey(step.key, answers) ? 1 : 0),
    0
  );
}
