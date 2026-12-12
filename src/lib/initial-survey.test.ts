import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InitialSurveyAnswersSchema,
  InitialSurveyDraftSchema,
  normalizeSurveyAnswers,
  normalizeSurveyDraftAnswers,
  validateSurveyStepAnswers,
  validateSurveyStepKey,
  type InitialSurveyAnswers,
} from './initial-survey';

const validAnswers: InitialSurveyAnswers = {
  semesterGroup: 'semester_3_4',
  majorGroup: 'tech_computer_it',
  majorOther: null,
  careerCertainty: 'some_options_confused',
  workReadiness: 'somewhat_ready',
  nearTermGoal: 'improve_missing_skills',
  goalOther: null,
  weeklyLearningTime: 'hours_3_5',
};

test('valid full answers pass server validation', () => {
  const parsed = InitialSurveyAnswersSchema.safeParse(validAnswers);
  assert.equal(parsed.success, true);
});

test('missing required answer is rejected', () => {
  const parsed = InitialSurveyAnswersSchema.safeParse({ ...validAnswers, workReadiness: undefined });
  assert.equal(parsed.success, false);
});

test('unknown option value is rejected', () => {
  const parsed = InitialSurveyAnswersSchema.safeParse({ ...validAnswers, semesterGroup: 'semester_9' });
  assert.equal(parsed.success, false);
});

test('"other" major requires non-empty text', () => {
  const parsed = InitialSurveyAnswersSchema.safeParse({
    ...validAnswers,
    majorGroup: 'other',
    majorOther: '   ',
  });
  assert.equal(parsed.success, false);
});

test('"other" goal requires non-empty text', () => {
  const parsed = InitialSurveyAnswersSchema.safeParse({
    ...validAnswers,
    nearTermGoal: 'other',
    goalOther: '',
  });
  assert.equal(parsed.success, false);
});

test('other text is trimmed and cleared when option is not "other"', () => {
  const withOther = normalizeSurveyAnswers({
    ...validAnswers,
    majorGroup: 'other',
    majorOther: '  Teknik Informatika  ',
    nearTermGoal: 'other',
    goalOther: '  Cari magang  ',
  });
  assert.equal(withOther.majorOther, 'Teknik Informatika');
  assert.equal(withOther.goalOther, 'Cari magang');

  const withoutOther = normalizeSurveyAnswers({
    ...validAnswers,
    majorGroup: 'tech_computer_it',
    majorOther: 'harus dibuang',
    nearTermGoal: 'find_career_fit',
    goalOther: 'harus dibuang',
  });
  assert.equal(withoutOther.majorOther, null);
  assert.equal(withoutOther.goalOther, null);
});

test('other text length limits are enforced', () => {
  const parsedMajor = InitialSurveyAnswersSchema.safeParse({
    ...validAnswers,
    majorGroup: 'other',
    majorOther: 'a'.repeat(101),
  });
  assert.equal(parsedMajor.success, false);

  const parsedGoal = InitialSurveyAnswersSchema.safeParse({
    ...validAnswers,
    nearTermGoal: 'other',
    goalOther: 'a'.repeat(151),
  });
  assert.equal(parsedGoal.success, false);
});

test('step validation requires an answer and the matching other text', () => {
  assert.equal(validateSurveyStepKey('semesterGroup', {}), false);
  assert.equal(validateSurveyStepKey('semesterGroup', { semesterGroup: 'semester_1_2' }), true);
  assert.equal(validateSurveyStepKey('majorGroup', { majorGroup: 'other', majorOther: '  ' }), false);
  assert.equal(validateSurveyStepKey('majorGroup', { majorGroup: 'other', majorOther: 'DKV' }), true);
  assert.equal(validateSurveyStepKey('majorGroup', { majorGroup: 'arts_design', majorOther: null }), true);
});

test('all six steps must be valid before completion', () => {
  assert.equal(validateSurveyStepAnswers({ ...validAnswers, weeklyLearningTime: undefined }), false);
  assert.equal(validateSurveyStepAnswers(validAnswers), true);
});

test('draft payload accepts partial answers and ignores cleared other text', () => {
  const parsed = InitialSurveyDraftSchema.safeParse({
    currentStep: 3,
    answers: { majorGroup: 'other', majorOther: '  Sistem Informasi  ' },
  });
  assert.equal(parsed.success, true);

  const normalized = normalizeSurveyDraftAnswers(parsed.success ? parsed.data.answers ?? {} : {});
  assert.equal(normalized.majorOther, 'Sistem Informasi');

  const switched = normalizeSurveyDraftAnswers({ majorGroup: 'science_health', majorOther: 'lama' });
  assert.equal(switched.majorOther, null);
});

test('draft payload rejects unknown fields and out-of-range steps', () => {
  assert.equal(
    InitialSurveyDraftSchema.safeParse({ currentStep: 7, answers: {} }).success,
    false
  );
  assert.equal(
    InitialSurveyDraftSchema.safeParse({ answers: { unknownField: 'x' } }).success,
    false
  );
});
