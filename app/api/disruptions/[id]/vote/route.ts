import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { getClientIp, getOrCreateVoterId, hashIp, setVoterCookie } from '@/lib/client-id';
import { rateLimit } from '@/lib/rate-limit';
import { activeReportsFilter } from '@/lib/retention';
import { z } from 'zod';

/**
 * Several people can share one IP (mobile carriers, public Wi-Fi), so this is
 * a cap rather than "one vote per IP". It stops someone from clearing cookies
 * and voting over and over on the same report.
 */
const MAX_VOTES_PER_IP_PER_REPORT = 5;

const voteSchema = z.object({
  /** The vote the user wants to have on this report; null removes it. */
  vote: z.enum(['up', 'down']).nullable(),
});

const toValue = (vote: 'up' | 'down' | null) => (vote === 'up' ? 1 : vote === 'down' ? -1 : 0);
const toVote = (value: number) => (value > 0 ? 'up' : value < 0 ? 'down' : null);

class VoteError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const entryId = Number.parseInt(id, 10);
  if (Number.isNaN(entryId)) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 });
  }

  const parsed = voteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid vote' }, { status: 400 });
  }

  const { voterId, isNew } = getOrCreateVoterId(request);
  const ipHash = hashIp(getClientIp(request));
  const newValue = toValue(parsed.data.vote);

  if (!(await rateLimit('vote', ipHash))) {
    return NextResponse.json({ error: 'Too many votes. Please try again later.' }, { status: 429 });
  }

  const castVote = () =>
    prisma.$transaction(
      async (tx) => {
        const entry = await tx.entry.findFirst({
          where: { id: entryId, ...activeReportsFilter() },
          select: { votes: true, updatedAt: true },
        });
        if (!entry) throw new VoteError(404, 'Report not found or expired');

        const existing = await tx.vote.findUnique({
          where: { entryId_voterId: { entryId, voterId } },
        });
        const oldValue = existing?.value ?? 0;
        if (oldValue === newValue) return { votes: entry.votes, myVote: toVote(newValue) };

        if (!existing) {
          const fromSameIp = await tx.vote.count({ where: { entryId, ipHash } });
          if (fromSameIp >= MAX_VOTES_PER_IP_PER_REPORT) {
            throw new VoteError(429, 'Too many votes from your network on this report');
          }
        }

        if (newValue === 0) {
          await tx.vote.delete({ where: { entryId_voterId: { entryId, voterId } } });
        } else {
          await tx.vote.upsert({
            where: { entryId_voterId: { entryId, voterId } },
            create: { entryId, voterId, value: newValue, ipHash },
            update: { value: newValue, ipHash },
          });
        }

        const updated = await tx.entry.update({
          where: { id: entryId },
          data: {
            votes: { increment: newValue - oldValue },
            // Only a new "still happening" vote extends the report's lifetime.
            // updatedAt is @updatedAt, so keep the old value explicitly otherwise.
            updatedAt: newValue === 1 ? new Date() : entry.updatedAt,
          },
          select: { votes: true },
        });
        return { votes: updated.votes, myVote: toVote(newValue) };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

  try {
    let result;
    try {
      result = await castVote();
    } catch (error) {
      // Two votes at the same moment: Postgres aborts one, retry it once
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2034', 'P2002'].includes(error.code)) {
        result = await castVote();
      } else {
        throw error;
      }
    }

    const response = NextResponse.json(result);
    if (isNew) setVoterCookie(response, voterId);
    return response;
  } catch (error) {
    if (error instanceof VoteError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    logger.error('Error voting on disruption:', error);
    return NextResponse.json({ error: 'Failed to record vote' }, { status: 500 });
  }
}
