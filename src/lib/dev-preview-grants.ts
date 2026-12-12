import crypto from 'node:crypto';
import { z } from 'zod';

export type ReportProductKey = 'interest_analysis' | 'skill_gap_report';

export const REPORT_PRODUCT_KEYS = ['interest_analysis', 'skill_gap_report'] as const;
export const DEV_PREVIEW_TTL_MS = 30 * 60 * 1000;
export const DEV_PREVIEW_COOKIE_PREFIX = 'gapless_dev_report_preview';

const GrantSchema = z
  .object({
    userId: z.string().min(1),
    assessmentId: z.uuid(),
    productKey: z.enum(REPORT_PRODUCT_KEYS),
    nonce: z.string().min(16),
    exp: z.number().int().positive(),
  })
  .strict();

const EnvelopeSchema = z
  .object({
    v: z.literal(2),
    grant: GrantSchema,
  })
  .strict();

export type DevPreviewGrant = z.infer<typeof GrantSchema>;

/**
 * Dev checkout simulation & report preview are allowed ONLY in local development
 * with an explicit server-only opt-in flag. Always fails closed in production.
 */
export function isDevCheckoutPreviewEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.DEV_CHECKOUT_PREVIEW === 'true' &&
    Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET)
  );
}

/**
 * Every grant gets its own cookie so writing one product never overwrites another.
 */
export function getDevPreviewCookieName(
  productKey: ReportProductKey,
  assessmentId: string
): string {
  return `${DEV_PREVIEW_COOKIE_PREFIX}_${productKey}_${assessmentId}`;
}

export function isDevPreviewCookieName(name: string): boolean {
  return name === DEV_PREVIEW_COOKIE_PREFIX || name.startsWith(`${DEV_PREVIEW_COOKIE_PREFIX}_`);
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
}

export function createDevPreviewGrant(params: {
  userId: string;
  assessmentId: string;
  productKey: ReportProductKey;
  ttlMs?: number;
  now?: number;
}): DevPreviewGrant {
  const now = params.now ?? Date.now();
  return {
    userId: params.userId,
    assessmentId: params.assessmentId,
    productKey: params.productKey,
    nonce: crypto.randomBytes(16).toString('hex'),
    exp: now + (params.ttlMs ?? DEV_PREVIEW_TTL_MS),
  };
}

export function encodeDevPreviewGrant(grant: DevPreviewGrant, secret: string): string {
  const encodedPayload = Buffer.from(
    JSON.stringify({ v: 2, grant } satisfies z.infer<typeof EnvelopeSchema>),
    'utf8'
  ).toString('base64url');
  return `${encodedPayload}.${signPayload(encodedPayload, secret)}`;
}

export function decodeDevPreviewGrant(
  token: string,
  secret: string,
  now: number = Date.now()
): DevPreviewGrant | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const expectedSig = signPayload(encodedPayload, secret);

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const rawJson = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(rawJson) as unknown;

    const envelope = EnvelopeSchema.safeParse(parsed);
    if (envelope.success) {
      return envelope.data.grant.exp > now ? envelope.data.grant : null;
    }

    // Backwards compatibility with the previous single-grant cookie payload.
    const legacy = GrantSchema.safeParse(parsed);
    if (legacy.success) {
      return legacy.data.exp > now ? legacy.data : null;
    }

    return null;
  } catch {
    return null;
  }
}

export function selectDevPreviewGrantsForResult(
  grants: readonly DevPreviewGrant[],
  userId: string,
  assessmentId: string,
  now: number = Date.now()
): DevPreviewGrant[] {
  return grants.filter(
    (grant) =>
      grant.userId === userId &&
      grant.assessmentId === assessmentId &&
      grant.exp > now
  );
}

export function collectDevPreviewProducts(
  grants: readonly DevPreviewGrant[],
  userId: string,
  assessmentId: string,
  now: number = Date.now()
): ReportProductKey[] {
  const matched = selectDevPreviewGrantsForResult(grants, userId, assessmentId, now);
  const products = new Set(matched.map((grant) => grant.productKey));
  return REPORT_PRODUCT_KEYS.filter((key) => products.has(key));
}
