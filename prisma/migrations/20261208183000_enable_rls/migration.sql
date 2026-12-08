-- Enable Row-Level Security on every table in the public schema.
--
-- The app only talks to the database through Prisma on the server, connecting
-- as the table owner (`postgres`), which is not subject to RLS. Supabase also
-- exposes the public schema through its Data API (PostgREST) to the `anon` and
-- `authenticated` roles, using the public anon key. With RLS off, anyone with
-- that key could read, change or delete every row.
--
-- No policies are added on purpose: with RLS on and no policy, `anon` and
-- `authenticated` get no rows at all, while Prisma keeps working unchanged.
ALTER TABLE "Line" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Entry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Vote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RateLimitHit" ENABLE ROW LEVEL SECURITY;

-- Prisma's own bookkeeping table also lives in public.
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- Belt and braces: remove the Data API roles' table and sequence grants.
-- These roles only exist on Supabase, so this is skipped on a plain Postgres.
DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE "Line", "Entry", "Vote", "RateLimitHit" FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
      IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
        EXECUTE format('REVOKE ALL ON TABLE "_prisma_migrations" FROM %I', r);
      END IF;
    END IF;
  END LOOP;
END
$$;
