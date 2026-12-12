import { cookies } from 'next/headers';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { assessmentResults } from '@/db/schema';
import {
  DEV_PREVIEW_TTL_MS,
  collectDevPreviewProducts,
  createDevPreviewGrant,
  decodeDevPreviewGrant,
  encodeDevPreviewGrant,
  getDevPreviewCookieName,
  isDevCheckoutPreviewEnabled,
  isDevPreviewCookieName,
  type DevPreviewGrant,
  type ReportProductKey,
} from '@/lib/dev-preview-grants';

export { isDevCheckoutPreviewEnabled };
export type { ReportProductKey };

const MAX_REVOKED_NONCES = 500;

declare global {
  var __gaplessRevokedPreviewNonces: Set<string> | undefined;
}

function getSigningSecret(): string | null {
  if (!isDevCheckoutPreviewEnabled()) return null;
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || null;
}

function getRevokedNonces(): Set<string> {
  if (!globalThis.__gaplessRevokedPreviewNonces) {
    globalThis.__gaplessRevokedPreviewNonces = new Set<string>();
  }
  return globalThis.__gaplessRevokedPreviewNonces;
}

function revokeNonce(nonce: string) {
  const set = getRevokedNonces();
  if (set.size >= MAX_REVOKED_NONCES) {
    const first = set.values().next().value;
    if (first) set.delete(first);
  }
  set.add(nonce);
}

async function readDevPreviewGrants(): Promise<DevPreviewGrant[]> {
  if (!isDevCheckoutPreviewEnabled()) return [];
  const secret = getSigningSecret();
  if (!secret) return [];

  const cookieStore = await cookies();
  const revoked = getRevokedNonces();
  const grants: DevPreviewGrant[] = [];

  for (const cookie of cookieStore.getAll()) {
    if (!isDevPreviewCookieName(cookie.name)) continue;
    const grant = decodeDevPreviewGrant(cookie.value, secret);
    if (!grant) continue;
    if (revoked.has(grant.nonce)) continue;
    grants.push(grant);
  }

  return grants;
}

export async function verifyOwnedAssessmentForProduct(
  userId: string,
  assessmentId: string,
  productKey: ReportProductKey
): Promise<{ ok: true } | { ok: false; status: 400 | 404; error: string }> {
  const assessment = await db.query.assessmentResults.findFirst({
    where: and(
      eq(assessmentResults.id, assessmentId),
      eq(assessmentResults.userId, userId)
    ),
    columns: {
      id: true,
      quizType: true,
      selectedCareer: true,
      careerSlug: true,
    },
  });

  if (!assessment) {
    return { ok: false, status: 404, error: 'Hasil asesmen tidak ditemukan.' };
  }
  if (productKey === 'interest_analysis' && assessment.quizType !== 'belum_tahu_minat') {
    return { ok: false, status: 400, error: 'Produk tidak tersedia untuk hasil ini.' };
  }
  if (productKey === 'skill_gap_report' && !assessment.selectedCareer && !assessment.careerSlug) {
    return { ok: false, status: 400, error: 'Pilih karier pada hasil asesmen terlebih dahulu.' };
  }

  return { ok: true };
}

export async function createDevPreviewSessionCookie(params: {
  userId: string;
  assessmentId: string;
  productKey: ReportProductKey;
}): Promise<boolean> {
  if (!isDevCheckoutPreviewEnabled()) return false;
  const secret = getSigningSecret();
  if (!secret) return false;

  const grant = createDevPreviewGrant(params);
  const token = encodeDevPreviewGrant(grant, secret);

  (await cookies()).set(
    getDevPreviewCookieName(grant.productKey, grant.assessmentId),
    token,
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: Math.floor(DEV_PREVIEW_TTL_MS / 1000),
    }
  );

  return true;
}

export async function clearDevPreviewSessionCookie(target?: {
  assessmentId: string;
  productKey: ReportProductKey;
}): Promise<void> {
  const cookieStore = await cookies();
  const secret = getSigningSecret();
  const targetName = target
    ? getDevPreviewCookieName(target.productKey, target.assessmentId)
    : null;

  for (const cookie of cookieStore.getAll()) {
    if (!isDevPreviewCookieName(cookie.name)) continue;
    if (targetName && cookie.name !== targetName) continue;

    if (secret) {
      const grant = decodeDevPreviewGrant(cookie.value, secret);
      if (grant) revokeNonce(grant.nonce);
    }
    cookieStore.delete(cookie.name);
  }
}

/**
 * Returns every product that has a valid development preview grant for the
 * signed-in user and assessment result. Grants are stored independently so
 * opening one report never revokes another.
 */
export async function getVerifiedDevPreviewProducts(
  userId?: string | null,
  assessmentId?: string | null
): Promise<ReportProductKey[]> {
  if (!isDevCheckoutPreviewEnabled()) return [];
  if (!userId || !assessmentId) return [];

  const grants = await readDevPreviewGrants();
  const candidateProducts = collectDevPreviewProducts(grants, userId, assessmentId);

  const verified: ReportProductKey[] = [];
  for (const productKey of candidateProducts) {
    const check = await verifyOwnedAssessmentForProduct(userId, assessmentId, productKey);
    if (check.ok) verified.push(productKey);
  }
  return verified;
}

export async function hasDevPreviewAccess(
  userId?: string | null,
  assessmentId?: string | null,
  productKey?: ReportProductKey
): Promise<boolean> {
  if (!productKey) return false;
  const products = await getVerifiedDevPreviewProducts(userId, assessmentId);
  return products.includes(productKey);
}
