-- =============================================================================
-- Supabase hardening. Supabase grants its API roles (anon, authenticated) access to
-- everything in the public schema, which its REST/GraphQL Data API then exposes to anyone
-- holding the public anon key. This app never uses the Data API (all access is server-side
-- through erp_app and the owner), so take those grants away — including on tables that
-- have no RLS, like User, Session and Account.
-- On plain Postgres (local dev, tests) these roles don't exist and this is a no-op.
-- =============================================================================

DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', r);
      -- Future tables created by migrations (run as the current owner role).
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', r);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', r);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', r);
    END IF;
  END LOOP;
END
$$;
