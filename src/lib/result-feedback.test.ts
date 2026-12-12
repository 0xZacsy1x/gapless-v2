import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mergeFeedbackOnOwnerLink,
  normalizeResultFeedbackInput,
  RESULT_FEEDBACK_VERSION,
  type ResultFeedbackMergeRow,
} from './result-feedback';

const input = (assessmentType: 'interest' | 'skill_gap', rating: number, reasons: string[] = [], otherText: string | null = null) => ({
  assessmentType,
  questionnaireVersion: RESULT_FEEDBACK_VERSION,
  rating,
  reasons,
  otherText,
});

test('feedback requires rating 1–6 and a known assessment type', () => {
  assert.equal(normalizeResultFeedbackInput(input('interest', 0)).ok, false);
  assert.equal(normalizeResultFeedbackInput(input('interest', 7)).ok, false);
  assert.equal(normalizeResultFeedbackInput({ ...input('interest', 3), assessmentType: 'unknown' }).ok, false);
  assert.equal(normalizeResultFeedbackInput({ ...input('interest', 3), questionnaireVersion: 2 }).ok, false);
});

test('low scores accept only distinct, type-specific reasons and optional text', () => {
  assert.deepEqual(normalizeResultFeedbackInput(input('interest', 2, ['does_not_fit_type', 'other'], '  Belum pas  ')), {
    ok: true,
    value: { assessmentType: 'interest', questionnaireVersion: 1, rating: 2, reasons: ['does_not_fit_type', 'other'], otherText: 'Belum pas' },
  });
  assert.equal(normalizeResultFeedbackInput(input('interest', 2, ['skills_already_mastered'])).ok, false);
  assert.equal(normalizeResultFeedbackInput(input('skill_gap', 2, ['does_not_fit_type'])).ok, false);
  assert.equal(normalizeResultFeedbackInput(input('skill_gap', 2, ['too_generic', 'too_generic'])).ok, false);
  assert.equal(normalizeResultFeedbackInput(input('skill_gap', 2, ['other'], 'a'.repeat(501))).ok, false);
  assert.deepEqual(normalizeResultFeedbackInput(input('skill_gap', 3, [], 'ignored')), {
    ok: true,
    value: { assessmentType: 'skill_gap', questionnaireVersion: 1, rating: 3, reasons: [], otherText: null },
  });
});

test('high scores clear stale reasons and other text', () => {
  assert.deepEqual(normalizeResultFeedbackInput(input('interest', 6, ['other'], 'Sebelumnya kurang pas')), {
    ok: true,
    value: { assessmentType: 'interest', questionnaireVersion: 1, rating: 6, reasons: [], otherText: null },
  });
});

test('account linking keeps the latest complete answer, including a cleared high score', () => {
  const oldAccount: ResultFeedbackMergeRow = {
    rating: 2, reasons: ['too_generic'], otherText: null, accessContext: 'free_preview', updatedAt: new Date('2026-01-01'),
  };
  const newAnonymous: ResultFeedbackMergeRow = {
    rating: 5, reasons: [], otherText: null, accessContext: 'free_preview', updatedAt: new Date('2026-01-02'),
  };
  assert.deepEqual(mergeFeedbackOnOwnerLink(oldAccount, newAnonymous), newAnonymous);
  assert.deepEqual(mergeFeedbackOnOwnerLink(newAnonymous, oldAccount), newAnonymous);
});
