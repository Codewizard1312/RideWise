-- ============================================================================
-- RideWise Seed Data: Provider Configurations (No Secrets)
-- ============================================================================

INSERT INTO public.provider_configurations (
  provider_id,
  display_name,
  integration_status,
  supported_categories,
  supports_deep_link,
  supports_route_deep_link,
  official_website,
  android_package_name,
  is_enabled
)
VALUES
  (
    'uber',
    'Uber',
    'LINK_ONLY',
    '["bike", "auto", "mini", "sedan", "suv"]'::jsonb,
    TRUE,
    TRUE,
    'https://m.uber.com/',
    'com.ubercab',
    TRUE
  ),
  (
    'ola',
    'Ola',
    'LINK_ONLY',
    '["bike", "auto", "mini", "sedan", "suv"]'::jsonb,
    TRUE,
    FALSE,
    'https://book.olacabs.com/',
    'com.olacabs.customer',
    TRUE
  ),
  (
    'rapido',
    'Rapido',
    'LINK_ONLY',
    '["bike", "auto", "mini"]'::jsonb,
    TRUE,
    FALSE,
    'https://www.rapido.bike/',
    'com.rapido.passenger',
    TRUE
  )
ON CONFLICT (provider_id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  supported_categories = EXCLUDED.supported_categories,
  supports_deep_link = EXCLUDED.supports_deep_link,
  supports_route_deep_link = EXCLUDED.supports_route_deep_link,
  official_website = EXCLUDED.official_website,
  android_package_name = EXCLUDED.android_package_name,
  updated_at = NOW();
