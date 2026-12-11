import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { z } from 'zod';

const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_COMPLETIONS = 3;
const recentByIp = new Map<string, number[]>();

const restUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  || (process.env.KV_URL?.startsWith('https://') ? process.env.KV_URL : undefined);
const restToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const distributedLimiter = restUrl && restToken
  ? new Ratelimit({
      redis: new Redis({ url: restUrl, token: restToken }),
      limiter: Ratelimit.slidingWindow(MAX_COMPLETIONS, '24 h'),
      prefix: 'gapless:assessment:anonymous',
    })
  : null;

export function getAssessmentClientIp(request: Request): string {
  const candidate = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')?.trim();
  const parsed = z.union([z.ipv4(), z.ipv6()]).safeParse(candidate);
  return parsed.success ? parsed.data : 'unknown';
}

export async function allowAnonymousAssessment(ip: string): Promise<boolean> {
  if (distributedLimiter) {
    return (await distributedLimiter.limit(ip)).success;
  }

  // This fallback is per process and resets when a serverless instance restarts.
  const now = Date.now();
  const recent = (recentByIp.get(ip) || []).filter((timestamp) => now - timestamp < WINDOW_MS);
  if (recent.length >= MAX_COMPLETIONS) {
    recentByIp.set(ip, recent);
    return false;
  }
  recent.push(now);
  recentByIp.set(ip, recent);
  return true;
}
