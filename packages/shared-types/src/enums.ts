export const RIDE_CATEGORIES = [
  'bike',
  'auto',
  'mini',
  'sedan',
  'suv',
] as const;

export type RideCategory = (typeof RIDE_CATEGORIES)[number];

export const PROVIDER_IDS = ['uber', 'ola', 'rapido'] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export const INTEGRATION_STATUSES = [
  'LIVE_API',
  'LINK_ONLY',
  'UNAVAILABLE',
  'MOCK',
] as const;

export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];

export const QUOTE_SOURCES = ['LIVE_API', 'DEMO', 'LINK_ONLY'] as const;

export type QuoteSource = (typeof QUOTE_SOURCES)[number];

export const THEME_MODES = ['light', 'dark', 'system'] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

export const BOOKING_REDIRECT_STATUSES = [
  'GENERATED',
  'EXPIRED_QUOTE',
  'UNSUPPORTED_LINK',
  'FAILED',
] as const;

export type BookingRedirectStatus = (typeof BOOKING_REDIRECT_STATUSES)[number];

export const CAPABILITY_INTEGRATION_STATUSES = [
  'FULL_JOURNEY_TRANSFER',
  'PARTIAL_JOURNEY_TRANSFER',
  'LINK_ONLY',
  'PARTNER_APPROVAL_REQUIRED',
  'UNAVAILABLE',
] as const;

export type CapabilityIntegrationStatus =
  (typeof CAPABILITY_INTEGRATION_STATUSES)[number];

export const BOOKING_MODES = ['view_all', 'selected_vehicle'] as const;

export type BookingMode = (typeof BOOKING_MODES)[number];

export const QUOTE_VALIDATION_STATUSES = [
  'VALID',
  'EXPIRED',
  'NOT_APPLICABLE',
] as const;

export type QuoteValidationStatus = (typeof QUOTE_VALIDATION_STATUSES)[number];
