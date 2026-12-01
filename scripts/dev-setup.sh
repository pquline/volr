#!/usr/bin/env bash
# One-command local environment: Postgres in a container, schema, lines and demo reports.
# Safe to re-run. Usage: npm run dev:setup
set -euo pipefail
cd "$(dirname "$0")/.."

CONTAINER=volr-dev-db
IMAGE=docker.io/library/postgres:17-alpine

if command -v docker >/dev/null 2>&1; then ENGINE=docker
elif command -v podman >/dev/null 2>&1; then ENGINE=podman
else echo "✗ Docker or Podman is required" >&2; exit 1; fi

if [ ! -f .env ]; then
  cp template.env .env
  echo "✓ Created .env from template.env"
fi
set -a; source .env; set +a

# Never touch a remote database: the import below deletes every report
case "${DATABASE_URL:-}" in
  *@localhost:*|*@127.0.0.1:*) ;;
  *) echo "✗ DATABASE_URL in .env is not a local database. Refusing to continue." >&2; exit 1 ;;
esac

if $ENGINE container inspect "$CONTAINER" >/dev/null 2>&1; then
  $ENGINE start "$CONTAINER" >/dev/null
  echo "✓ Started existing $CONTAINER container"
else
  $ENGINE run -d --name "$CONTAINER" \
    -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=volr \
    -p 5432:5432 -v volr-dev-db:/var/lib/postgresql/data "$IMAGE" >/dev/null
  echo "✓ Created $CONTAINER container ($ENGINE)"
fi

printf "… Waiting for Postgres"
for _ in $(seq 1 30); do
  if $ENGINE exec "$CONTAINER" pg_isready -U postgres -d volr >/dev/null 2>&1; then break; fi
  printf "."; sleep 1
done
echo

npx prisma migrate deploy
npx tsx scripts/import-lines.ts
npx tsx scripts/seed-dev.ts

echo
echo "✓ Ready. Start the app with: npm run dev"
echo "  Stop the database with:    $ENGINE stop $CONTAINER"
