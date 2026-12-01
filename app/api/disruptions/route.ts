import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { activeReportsFilter } from '@/lib/retention';
import { getClientIp, hashIp, readVoterId } from '@/lib/client-id';
import { rateLimit } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';
import { z } from 'zod';
import { protectApiRoute } from '@/lib/security';

const disruptionSchema = z.object({
  city: z.string().min(1),
  lineName: z.string().trim().min(1).max(40),
  station: z.string().trim().min(1).max(80),
  comment: z.string().trim().max(40).optional(),
});

/** Trim and collapse whitespace, but keep the user's capitalization ("Gare de Lyon"). */
const normalizeName = (text: string) => text.trim().replace(/\s+/g, ' ');

const sameName = (a: string, b: string) =>
  a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;

async function handler(request: NextRequest) {
  try {
    if (request.method === 'POST') {
      if (!(await rateLimit('submit', hashIp(getClientIp(request))))) {
        return NextResponse.json(
          { error: 'Too many reports. Please try again in a few minutes.' },
          { status: 429 }
        );
      }

      const validationResult = disruptionSchema.safeParse(await request.json());
      if (!validationResult.success) {
        return NextResponse.json(
          { error: 'Invalid input data', details: validationResult.error.format() },
          { status: 400 }
        );
      }

      const { city, comment } = validationResult.data;
      const lineName = normalizeName(validationResult.data.lineName);
      let station = normalizeName(validationResult.data.station);

      // Match official lines and stations case-insensitively so "gare de lyon"
      // is stored with its official spelling instead of creating a variant.
      const cityLines = await prisma.line.findMany({
        where: { city },
        select: { id: true, name: true, stations: true },
      });
      let lineRecord = cityLines.find((l) => sameName(l.name, lineName));

      if (lineRecord) {
        station = lineRecord.stations.find((s) => sameName(s, station)) ?? station;
      } else {
        lineRecord = await prisma.line.create({
          data: {
            city,
            name: lineName,
            type: 'custom',
            order: 999,
            stations: [station],
            isCustom: true,
          },
          select: { id: true, name: true, stations: true },
        });
        logger.info(`Created new custom line: ${lineName} for city: ${city}`);
      }

      const entry = await prisma.entry.create({
        data: {
          city,
          lineName: lineRecord.name,
          station,
          comment: comment || '',
          lineId: lineRecord.id,
        },
      });

      logger.info(`Created new disruption entry: ${entry.id}`);
      return NextResponse.json(entry, { status: 201 });
    }

    if (request.method === 'GET') {
      const { searchParams } = new URL(request.url);
      const city = searchParams.get('city');
      const line = searchParams.get('line');
      const station = searchParams.get('station');

      if (!city) {
        return NextResponse.json(
          { error: 'City parameter is required' },
          { status: 400 }
        );
      }

      const voterId = readVoterId(request);

      const entries = await prisma.entry.findMany({
        where: {
          city,
          ...activeReportsFilter(),
          ...(line && { lineName: line }),
          ...(station && { station }),
        },
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          line: { select: { type: true, isCustom: true } },
          // Only this browser's own vote, so the UI can highlight it
          ballots: voterId
            ? { where: { voterId }, select: { value: true } }
            : false,
        },
      });

      return NextResponse.json(
        entries.map(({ ballots, ...entry }) => ({
          ...entry,
          myVote: ballots?.[0]?.value === 1 ? 'up' : ballots?.[0]?.value === -1 ? 'down' : null,
        })),
        { headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    return NextResponse.json(
      { error: 'Method not allowed' },
      { status: 405 }
    );
  } catch (error) {
    logger.error('Error handling disruption:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const GET = protectApiRoute(handler);
export const POST = protectApiRoute(handler);
