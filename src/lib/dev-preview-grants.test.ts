import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  DEV_PREVIEW_COOKIE_PREFIX,
  DEV_PREVIEW_TTL_MS,
  collectDevPreviewProducts,
  createDevPreviewGrant,
  decodeDevPreviewGrant,
  encodeDevPreviewGrant,
  getDevPreviewCookieName,
  isDevCheckoutPreviewEnabled,
  isDevPreviewCookieName,
  type DevPreviewGrant,
} from './dev-preview-grants';

const SECRET = 'test-secret-value';
const USER = 'user-1';
const OTHER_USER = 'user-2';
const ASSESSMENT = '11111111-1111-4111-8111-111111111111';
const OTHER_ASSESSMENT = '22222222-2222-4222-8222-222222222222';

function setEnv(key: string, value: string | undefined) {
  const env = process.env as Record<string, string | undefined>;
  if (value === undefined) delete env[key];
  else env[key] = value;
}

function buildGrant(overrides: Partial<DevPreviewGrant> = {}): DevPreviewGrant {
  return {
    userId: USER,
    assessmentId: ASSESSMENT,
    productKey: 'interest_analysis',
    nonce: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + 60_000,
    ...overrides,
  };
}

test('dev preview is only enabled in development with explicit opt-in and a secret', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalFlag = process.env.DEV_CHECKOUT_PREVIEW;
  const originalAuthSecret = process.env.AUTH_SECRET;
  const originalNextAuthSecret = process.env.NEXTAUTH_SECRET;

  try {
    setEnv('NODE_ENV', 'development');
    setEnv('DEV_CHECKOUT_PREVIEW', 'true');
    setEnv('AUTH_SECRET', 'secret');
    assert.equal(isDevCheckoutPreviewEnabled(), true);

    setEnv('NODE_ENV', 'production');
    assert.equal(isDevCheckoutPreviewEnabled(), false);

    setEnv('NODE_ENV', 'development');
    setEnv('DEV_CHECKOUT_PREVIEW', 'false');
    assert.equal(isDevCheckoutPreviewEnabled(), false);

    setEnv('DEV_CHECKOUT_PREVIEW', 'true');
    setEnv('AUTH_SECRET', undefined);
    setEnv('NEXTAUTH_SECRET', undefined);
    assert.equal(isDevCheckoutPreviewEnabled(), false);
  } finally {
    setEnv('NODE_ENV', originalNodeEnv);
    setEnv('DEV_CHECKOUT_PREVIEW', originalFlag);
    setEnv('AUTH_SECRET', originalAuthSecret);
    setEnv('NEXTAUTH_SECRET', originalNextAuthSecret);
  }
});

test('each grant has its own cookie name keyed by product and assessment', () => {
  const interest = getDevPreviewCookieName('interest_analysis', ASSESSMENT);
  const skill = getDevPreviewCookieName('skill_gap_report', ASSESSMENT);

  assert.notEqual(interest, skill);
  assert.notEqual(interest, getDevPreviewCookieName('interest_analysis', OTHER_ASSESSMENT));
  assert.ok(interest.startsWith(`${DEV_PREVIEW_COOKIE_PREFIX}_`));
  assert.ok(isDevPreviewCookieName(interest));
  assert.ok(isDevPreviewCookieName(skill));
  assert.ok(isDevPreviewCookieName(DEV_PREVIEW_COOKIE_PREFIX));
  assert.equal(isDevPreviewCookieName('unrelated_cookie'), false);
});

test('grant encoding round-trips and preserves independent values', () => {
  const interest = createDevPreviewGrant({
    userId: USER,
    assessmentId: ASSESSMENT,
    productKey: 'interest_analysis',
  });
  const skill = createDevPreviewGrant({
    userId: USER,
    assessmentId: ASSESSMENT,
    productKey: 'skill_gap_report',
  });

  assert.notEqual(interest.nonce, skill.nonce);
  assert.ok(interest.exp > Date.now());
  assert.ok(interest.exp <= Date.now() + DEV_PREVIEW_TTL_MS + 1_000);

  assert.deepEqual(
    decodeDevPreviewGrant(encodeDevPreviewGrant(interest, SECRET), SECRET),
    interest
  );
  assert.deepEqual(
    decodeDevPreviewGrant(encodeDevPreviewGrant(skill, SECRET), SECRET),
    skill
  );
});

test('tampered, expired, and wrong-secret tokens are rejected', () => {
  const grant = buildGrant();
  const token = encodeDevPreviewGrant(grant, SECRET);

  assert.equal(decodeDevPreviewGrant(`${token}x`, SECRET), null);
  assert.equal(decodeDevPreviewGrant(token, 'another-secret'), null);
  assert.equal(decodeDevPreviewGrant(token, SECRET, grant.exp), null);
});

test('legacy single-grant cookies are still accepted', () => {
  const grant = buildGrant();
  const encodedPayload = Buffer.from(JSON.stringify(grant), 'utf8').toString('base64url');
  const signature = crypto.createHmac('sha256', SECRET).update(encodedPayload).digest('base64url');

  assert.deepEqual(decodeDevPreviewGrant(`${encodedPayload}.${signature}`, SECRET), grant);
});

test('product collection resolves each grant independently in a stable order', () => {
  const interest = buildGrant({ productKey: 'interest_analysis' });
  const skill = buildGrant({ productKey: 'skill_gap_report' });

  assert.deepEqual(collectDevPreviewProducts([], USER, ASSESSMENT), []);
  assert.deepEqual(collectDevPreviewProducts([interest], USER, ASSESSMENT), [
    'interest_analysis',
  ]);
  assert.deepEqual(collectDevPreviewProducts([skill], USER, ASSESSMENT), [
    'skill_gap_report',
  ]);
  assert.deepEqual(collectDevPreviewProducts([interest, skill], USER, ASSESSMENT), [
    'interest_analysis',
    'skill_gap_report',
  ]);
  assert.deepEqual(collectDevPreviewProducts([skill, interest], USER, ASSESSMENT), [
    'interest_analysis',
    'skill_gap_report',
  ]);
});

test('grants cannot be reused by another user or unrelated assessment', () => {
  const interest = buildGrant({ productKey: 'interest_analysis' });
  const skill = buildGrant({ productKey: 'skill_gap_report' });

  assert.deepEqual(collectDevPreviewProducts([interest, skill], OTHER_USER, ASSESSMENT), []);
  assert.deepEqual(
    collectDevPreviewProducts([interest, skill], USER, OTHER_ASSESSMENT),
    []
  );
});

test('expired grants are ignored when resolving access', () => {
  const now = Date.now();
  const expiredInterest = buildGrant({
    productKey: 'interest_analysis',
    exp: now - 1,
  });
  const activeSkill = buildGrant({
    productKey: 'skill_gap_report',
    exp: now + 60_000,
  });

  assert.deepEqual(
    collectDevPreviewProducts([expiredInterest, activeSkill], USER, ASSESSMENT, now),
    ['skill_gap_report']
  );
});
