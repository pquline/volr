import { createHmac, randomUUID } from 'crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { logger } from './logger';

export const VOTER_COOKIE = 'volr_voter';
const VOTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Client IP as set by Vercel's proxy (falls back to "unknown" locally). */
export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-real-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

let warned = false;
function hashSecret(): string {
  const secret = process.env.IP_HASH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production' && !warned) {
    warned = true;
    logger.warn('IP_HASH_SECRET is not set: using an insecure default');
  }
  return 'volr-dev-only-secret';
}

/**
 * Pseudonymous, non-reversible IP fingerprint. The key changes every UTC day,
 * so hashes from different days can't be linked to each other.
 */
export function hashIp(ip: string, date = new Date()): string {
  const day = date.toISOString().slice(0, 10);
  const dailyKey = createHmac('sha256', hashSecret()).update(day).digest();
  return createHmac('sha256', dailyKey).update(ip).digest('base64url').slice(0, 32);
}

const VOTER_ID_RE = /^[0-9a-f-]{36}$/;

/** Existing anonymous voter id from the cookie, if valid. */
export function readVoterId(req: NextRequest): string | undefined {
  const id = req.cookies.get(VOTER_COOKIE)?.value;
  return id && VOTER_ID_RE.test(id) ? id : undefined;
}

/** Returns the voter id, creating one when the browser doesn't have it yet. */
export function getOrCreateVoterId(req: NextRequest): { voterId: string; isNew: boolean } {
  const existing = readVoterId(req);
  return existing ? { voterId: existing, isNew: false } : { voterId: randomUUID(), isNew: true };
}

export function setVoterCookie(res: NextResponse, voterId: string) {
  res.cookies.set(VOTER_COOKIE, voterId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: VOTER_COOKIE_MAX_AGE,
  });
}
