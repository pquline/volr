/**
 * Demo reports for local development. Refuses to run against a remote database.
 * Usage: npx tsx scripts/seed-dev.ts
 */
import { PrismaClient } from '@prisma/client';

const url = process.env.DATABASE_URL ?? '';
if (!/@(localhost|127\.0\.0\.1):/.test(url)) {
  console.error('✗ DATABASE_URL is not a local database. Refusing to seed.');
  process.exit(1);
}

const prisma = new PrismaClient();
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

const demo = [
  { city: 'Paris', line: '1', station: 'Châtelet', comment: 'Trafic interrompu', votes: 6, ago: 3 },
  { city: 'Paris', line: '14', station: 'Gare de Lyon', comment: '', votes: 2, ago: 12 },
  { city: 'Paris', line: 'RER A', station: 'Nation', comment: 'Gros retards', votes: 1, ago: 25 },
  { city: 'Paris', line: 'T3a', station: 'Porte de Vincennes', comment: 'Tram à l’arrêt', votes: 0, ago: 48 },
  { city: 'Paris', line: '4', station: 'Montparnasse-Bienvenüe', comment: 'Escalators en panne', votes: -2, ago: 95 },
  { city: 'Marseille', line: 'M1', station: 'Vieux-Port', comment: 'Station fermée', votes: 3, ago: 8 },
  { city: 'Rennes', line: 'A', station: 'République', comment: 'Métro arrêté', votes: 1, ago: 15 },
];

async function main() {
  let created = 0;
  for (const d of demo) {
    const line = await prisma.line.findFirst({ where: { city: d.city, name: d.line } });
    if (!line) {
      console.warn(`  skipped ${d.city} line ${d.line} (not in lines.json)`);
      continue;
    }
    const station = line.stations.find((s) => s === d.station) ?? line.stations[0];
    const at = minutesAgo(d.ago);
    await prisma.entry.create({
      data: {
        city: d.city, lineId: line.id, lineName: line.name, station,
        comment: d.comment, votes: d.votes, createdAt: at, updatedAt: at,
      },
    });
    created++;
  }
  console.log(`[INFO] Seeded ${created} demo reports`);
}

main().finally(() => prisma.$disconnect());
