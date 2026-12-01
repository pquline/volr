import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { MIN_VOTES, REPORT_TTL_MS } from '@/lib/retention';
import { RATE_LIMIT_RETENTION_MS } from '@/lib/rate-limit';

/**
 * Deletes expired reports and orphaned custom lines.
 *
 * Triggered by Vercel Cron (see vercel.json). Vercel sends
 * `Authorization: Bearer $CRON_SECRET`, so set CRON_SECRET in the project's
 * environment variables. Expired reports are already hidden by the public API,
 * so how often this runs only affects database size, not what users see.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const cutoff = new Date(Date.now() - REPORT_TTL_MS);

    const [entries, lines, hits] = await prisma.$transaction([
      // Votes are removed with their report (ON DELETE CASCADE)
      prisma.entry.deleteMany({
        where: { OR: [{ updatedAt: { lt: cutoff } }, { votes: { lte: MIN_VOTES } }] },
      }),
      prisma.line.deleteMany({
        where: { isCustom: true, entries: { none: {} } },
      }),
      prisma.rateLimitHit.deleteMany({
        where: { createdAt: { lt: new Date(Date.now() - RATE_LIMIT_RETENTION_MS) } },
      }),
    ]);

    logger.info(`Cleanup: deleted ${entries.count} reports, ${lines.count} custom lines, ${hits.count} rate-limit rows`);
    return NextResponse.json({
      deletedReports: entries.count,
      deletedCustomLines: lines.count,
      deletedRateLimitHits: hits.count,
    });
  } catch (error) {
    logger.error('Cleanup failed', error);
    return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 });
  }
}
