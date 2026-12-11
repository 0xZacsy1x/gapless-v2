import { cookies } from 'next/headers';
import { z } from 'zod';

export const ANONYMOUS_SESSION_COOKIE = 'gapless_anon_session';
export const AnonymousSessionIdSchema = z.uuid();

export async function readAnonymousSessionId(): Promise<string | null> {
  const value = (await cookies()).get(ANONYMOUS_SESSION_COOKIE)?.value;
  const parsed = AnonymousSessionIdSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function getOrCreateAnonymousSessionId(): Promise<string> {
  const existing = await readAnonymousSessionId();
  if (existing) return existing;

  const id = crypto.randomUUID();
  (await cookies()).set(ANONYMOUS_SESSION_COOKIE, id, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  return id;
}

export async function clearAnonymousSessionId(): Promise<void> {
  (await cookies()).delete(ANONYMOUS_SESSION_COOKIE);
}
