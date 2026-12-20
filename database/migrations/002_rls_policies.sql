-- ============================================================================
-- RideWise PostgreSQL / Supabase Migration 002: Row Level Security (RLS)
-- Compatible with Supabase Auth (auth.uid()) and standard PostgreSQL.
-- ============================================================================

-- Ensure helper schema/function exists when running on plain PostgreSQL outside Supabase
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    CREATE SCHEMA auth;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    CREATE FUNCTION auth.uid() RETURNS UUID AS $fn$
      SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
    $fn$ LANGUAGE sql STABLE;
  END IF;
END
$$;

-- Non-exposed private schema for SECURITY DEFINER RLS helpers
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (select auth.uid()) IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = (select auth.uid()) AND role = 'admin' AND is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- Enable RLS on all tables
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fare_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- user_profiles: users read/update only their own profile; admins can read all
CREATE POLICY user_profiles_select_own ON public.user_profiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = id OR private.is_admin());

CREATE POLICY user_profiles_insert_own ON public.user_profiles
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY user_profiles_update_own ON public.user_profiles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY user_profiles_delete_own ON public.user_profiles
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = id);

-- saved_locations: strict owner isolation
CREATE POLICY saved_locations_select_own ON public.saved_locations
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY saved_locations_insert_own ON public.saved_locations
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY saved_locations_update_own ON public.saved_locations
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY saved_locations_delete_own ON public.saved_locations
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- user_preferences: strict owner isolation
CREATE POLICY user_preferences_select_own ON public.user_preferences
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY user_preferences_insert_own ON public.user_preferences
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY user_preferences_update_own ON public.user_preferences
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY user_preferences_delete_own ON public.user_preferences
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- ride_searches: owners read/insert/delete their own searches; admins may inspect
CREATE POLICY ride_searches_select_own ON public.ride_searches
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR private.is_admin());

CREATE POLICY ride_searches_insert_own ON public.ride_searches
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY ride_searches_delete_own ON public.ride_searches
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- fare_comparisons: readable only via parent ride_searches ownership
CREATE POLICY fare_comparisons_select_own ON public.fare_comparisons
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.ride_searches rs
      WHERE rs.id = fare_comparisons.search_id
        AND (rs.user_id = (select auth.uid()) OR private.is_admin())
    )
  );

-- provider_quotes: readable only via parent ride_searches ownership
CREATE POLICY provider_quotes_select_own ON public.provider_quotes
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.ride_searches rs
      WHERE rs.id = provider_quotes.search_id
        AND (rs.user_id = (select auth.uid()) OR private.is_admin())
    )
  );

-- booking_redirects: owner isolation
CREATE POLICY booking_redirects_select_own ON public.booking_redirects
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR private.is_admin());

CREATE POLICY booking_redirects_insert_own ON public.booking_redirects
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- provider_configurations: read non-secret metadata; admin-only write
CREATE POLICY provider_configurations_public_read ON public.provider_configurations
  FOR SELECT TO anon, authenticated
  USING (TRUE);

CREATE POLICY provider_configurations_admin_insert ON public.provider_configurations
  FOR INSERT TO authenticated
  WITH CHECK (private.is_admin());

CREATE POLICY provider_configurations_admin_update ON public.provider_configurations
  FOR UPDATE TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

CREATE POLICY provider_configurations_admin_delete ON public.provider_configurations
  FOR DELETE TO authenticated
  USING (private.is_admin());

-- admin_audit_logs: admin-only access
CREATE POLICY admin_audit_logs_admin_select ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (private.is_admin());

CREATE POLICY admin_audit_logs_admin_insert ON public.admin_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (private.is_admin());
