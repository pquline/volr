-- Add an explicit deny-all policy for the Supabase Data API roles.
--
-- The previous migration turned RLS on with no policies, which already blocks
-- `anon` and `authenticated` completely. Supabase's linter still flags each
-- table as "RLS enabled, no policy", so this states the intent in a policy:
-- the Data API roles may never see or change a row. Prisma connects as the
-- table owner, which RLS does not apply to, so the app is unaffected.
--
-- It also stops new tables, sequences and functions created by this role in
-- public from being granted to the Data API roles by default.
--
-- These roles only exist on Supabase, so this is skipped on a plain Postgres.
DO $$
DECLARE
  t text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    FOREACH t IN ARRAY ARRAY['Line', 'Entry', 'Vote', 'RateLimitHit', '_prisma_migrations'] LOOP
      IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
        EXECUTE format(
          'CREATE POLICY "Deny Data API access" ON public.%I AS PERMISSIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)',
          t
        );
      END IF;
    END LOOP;

    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
  END IF;
END
$$;
