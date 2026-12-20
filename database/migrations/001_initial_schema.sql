-- ============================================================================
-- RideWise PostgreSQL / Supabase Migration 001: Normalized Core Schema
-- Tables:
--   1. user_profiles
--   2. user_preferences
--   3. saved_locations
--   4. provider_configurations
--   5. ride_searches
--   6. fare_comparisons
--   7. provider_quotes
--   8. booking_redirects
--   9. admin_audit_logs
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger function to maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. user_profiles
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  phone_number TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  default_city TEXT NOT NULL DEFAULT 'Delhi NCR',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  password_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles (role);

CREATE TRIGGER trg_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. saved_locations
CREATE TABLE IF NOT EXISTS public.saved_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT 'other' CHECK (tag IN ('home', 'work', 'other')),
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  place_id TEXT,
  city TEXT NOT NULL DEFAULT 'Delhi NCR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_locations_user_id ON public.saved_locations (user_id);

CREATE TRIGGER trg_saved_locations_updated_at
BEFORE UPDATE ON public.saved_locations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. user_preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  preferred_categories JSONB NOT NULL DEFAULT '["bike", "auto", "mini"]'::jsonb,
  show_demo_quotes BOOLEAN NOT NULL DEFAULT TRUE,
  default_pickup_location_id UUID REFERENCES public.saved_locations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_user_preferences_updated_at
BEFORE UPDATE ON public.user_preferences
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. provider_configurations (Non-secret operational metadata only; secrets stay in env/vault)
CREATE TABLE IF NOT EXISTS public.provider_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id TEXT NOT NULL UNIQUE CHECK (provider_id IN ('uber', 'ola', 'rapido')),
  display_name TEXT NOT NULL,
  integration_status TEXT NOT NULL DEFAULT 'LINK_ONLY'
    CHECK (integration_status IN ('LIVE_API', 'LINK_ONLY', 'UNAVAILABLE', 'MOCK')),
  supported_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  supports_deep_link BOOLEAN NOT NULL DEFAULT TRUE,
  supports_route_deep_link BOOLEAN NOT NULL DEFAULT FALSE,
  official_website TEXT NOT NULL,
  android_package_name TEXT,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_health_check_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_provider_configurations_updated_at
BEFORE UPDATE ON public.provider_configurations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. ride_searches
CREATE TABLE IF NOT EXISTS public.ride_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  is_guest BOOLEAN NOT NULL DEFAULT TRUE,
  city TEXT NOT NULL DEFAULT 'Delhi NCR',
  pickup_label TEXT NOT NULL,
  pickup_address TEXT NOT NULL,
  pickup_lat DOUBLE PRECISION NOT NULL CHECK (pickup_lat BETWEEN -90 AND 90),
  pickup_lng DOUBLE PRECISION NOT NULL CHECK (pickup_lng BETWEEN -180 AND 180),
  pickup_place_id TEXT,
  destination_label TEXT NOT NULL,
  destination_address TEXT NOT NULL,
  destination_lat DOUBLE PRECISION NOT NULL CHECK (destination_lat BETWEEN -90 AND 90),
  destination_lng DOUBLE PRECISION NOT NULL CHECK (destination_lng BETWEEN -180 AND 180),
  destination_place_id TEXT,
  requested_categories JSONB NOT NULL,
  distance_meters INTEGER NOT NULL CHECK (distance_meters >= 0),
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
  route_source TEXT NOT NULL DEFAULT 'ESTIMATED_FALLBACK',
  encoded_polyline TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ride_searches_user_created
  ON public.ride_searches (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ride_searches_created_at
  ON public.ride_searches (created_at DESC);

CREATE TRIGGER trg_ride_searches_updated_at
BEFORE UPDATE ON public.ride_searches
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. fare_comparisons
CREATE TABLE IF NOT EXISTS public.fare_comparisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  search_id UUID NOT NULL REFERENCES public.ride_searches(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('bike', 'auto', 'mini', 'sedan', 'suv')),
  cheapest_provider TEXT CHECK (cheapest_provider IN ('uber', 'ola', 'rapido')),
  cheapest_fare NUMERIC(10, 2),
  highest_provider TEXT CHECK (highest_provider IN ('uber', 'ola', 'rapido')),
  highest_fare NUMERIC(10, 2),
  savings_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  savings_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
  comparable_quote_count INTEGER NOT NULL DEFAULT 0,
  contains_demo_quotes BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (search_id, category)
);

CREATE INDEX IF NOT EXISTS idx_fare_comparisons_search_id
  ON public.fare_comparisons (search_id);

CREATE TRIGGER trg_fare_comparisons_updated_at
BEFORE UPDATE ON public.fare_comparisons
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. provider_quotes
CREATE TABLE IF NOT EXISTS public.provider_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  search_id UUID NOT NULL REFERENCES public.ride_searches(id) ON DELETE CASCADE,
  comparison_id UUID REFERENCES public.fare_comparisons(id) ON DELETE CASCADE,
  quote_id TEXT NOT NULL,
  provider_id TEXT NOT NULL CHECK (provider_id IN ('uber', 'ola', 'rapido')),
  category TEXT NOT NULL CHECK (category IN ('bike', 'auto', 'mini', 'sedan', 'suv')),
  provider_ride_type TEXT NOT NULL,
  estimated_fare_min NUMERIC(10, 2) NOT NULL CHECK (estimated_fare_min >= 0),
  estimated_fare_max NUMERIC(10, 2) NOT NULL CHECK (estimated_fare_max >= estimated_fare_min),
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  quote_source TEXT NOT NULL CHECK (quote_source IN ('LIVE_API', 'DEMO', 'LINK_ONLY')),
  integration_status TEXT NOT NULL CHECK (integration_status IN ('LIVE_API', 'LINK_ONLY', 'UNAVAILABLE', 'MOCK')),
  eta_minutes INTEGER,
  estimated_duration_minutes INTEGER,
  distance_km NUMERIC(8, 2),
  quoted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  booking_link_available BOOLEAN NOT NULL DEFAULT TRUE,
  supports_route_deep_link BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_provider_quotes_search_id
  ON public.provider_quotes (search_id);
CREATE INDEX IF NOT EXISTS idx_provider_quotes_quote_id
  ON public.provider_quotes (quote_id);

CREATE TRIGGER trg_provider_quotes_updated_at
BEFORE UPDATE ON public.provider_quotes
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. booking_redirects
CREATE TABLE IF NOT EXISTS public.booking_redirects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  search_id UUID NOT NULL REFERENCES public.ride_searches(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  quote_id TEXT NOT NULL,
  provider_id TEXT NOT NULL CHECK (provider_id IN ('uber', 'ola', 'rapido')),
  category TEXT NOT NULL CHECK (category IN ('bike', 'auto', 'mini', 'sedan', 'suv')),
  platform TEXT NOT NULL CHECK (platform IN ('web', 'pwa', 'android')),
  status TEXT NOT NULL CHECK (status IN ('GENERATED', 'EXPIRED_QUOTE', 'UNSUPPORTED_LINK', 'FAILED')),
  target_web_url TEXT NOT NULL,
  target_deep_link TEXT,
  passes_pickup_and_destination BOOLEAN NOT NULL DEFAULT FALSE,
  quote_fresh BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_redirects_user_created
  ON public.booking_redirects (user_id, created_at DESC);

CREATE TRIGGER trg_booking_redirects_updated_at
BEFORE UPDATE ON public.booking_redirects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. admin_audit_logs
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_resource TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);

CREATE TRIGGER trg_admin_audit_logs_updated_at
BEFORE UPDATE ON public.admin_audit_logs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
