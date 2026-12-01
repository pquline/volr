import { prisma } from './prisma';

export const RATE_LIMITS = {
  /** New reports per IP */
  submit: { limit: 5, windowMs: 10 * 60 * 1000 },
  /** Vote changes per IP, across all reports */
  vote: { limit: 60, windowMs: 10 * 60 * 1000 },
} as const;

/** Longest window above; the cleanup job deletes older hits. */
export const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;

/**
 * Sliding-window limiter stored in Postgres, so it works across Vercel's
 * serverless instances (an in-memory Map is reset on every cold start).
 * Returns true when the action is allowed (and records it).
 */
export async function rateLimit(
  action: keyof typeof RATE_LIMITS,
  ipHash: string
): Promise<boolean> {
  const { limit, windowMs } = RATE_LIMITS[action];
  const key = `${action}:${ipHash}`;
  const since = new Date(Date.now() - windowMs);

  const recent = await prisma.rateLimitHit.count({
    where: { key, createdAt: { gte: since } },
  });
  if (recent >= limit) return false;

  await prisma.rateLimitHit.create({ data: { key } });
  return true;
}
