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

-- Helper function to identify admin users safely
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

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
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY user_profiles_insert_own ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY user_profiles_update_own ON public.user_profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY user_profiles_delete_own ON public.user_profiles
  FOR DELETE USING (auth.uid() = id);

-- saved_locations: strict owner isolation
CREATE POLICY saved_locations_owner_all ON public.saved_locations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- user_preferences: strict owner isolation
CREATE POLICY user_preferences_owner_all ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ride_searches: owners read/delete their own searches; admins may inspect aggregate records
CREATE POLICY ride_searches_select_own ON public.ride_searches
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY ride_searches_insert_own ON public.ride_searches
  FOR INSERT WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY ride_searches_delete_own ON public.ride_searches
  FOR DELETE USING (auth.uid() = user_id);

-- fare_comparisons: readable only via parent ride_searches ownership
CREATE POLICY fare_comparisons_select_own ON public.fare_comparisons
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.ride_searches rs
      WHERE rs.id = fare_comparisons.search_id
        AND (rs.user_id = auth.uid() OR public.is_admin())
    )
  );

-- provider_quotes: readable only via parent ride_searches ownership
CREATE POLICY provider_quotes_select_own ON public.provider_quotes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.ride_searches rs
      WHERE rs.id = provider_quotes.search_id
        AND (rs.user_id = auth.uid() OR public.is_admin())
    )
  );

-- booking_redirects: owner isolation
CREATE POLICY booking_redirects_select_own ON public.booking_redirects
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY booking_redirects_insert_own ON public.booking_redirects
  FOR INSERT WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

-- provider_configurations: public read of non-secret metadata; admin-only write
CREATE POLICY provider_configurations_public_read ON public.provider_configurations
  FOR SELECT USING (TRUE);

CREATE POLICY provider_configurations_admin_write ON public.provider_configurations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- admin_audit_logs: admin-only read/write
CREATE POLICY admin_audit_logs_admin_only ON public.admin_audit_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
