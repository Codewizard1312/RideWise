import type {
  BookingMode,
  BookingRedirectStatus,
  CapabilityIntegrationStatus,
  ProviderId,
  QuoteValidationStatus,
  RideCategory,
} from './enums.js';
import type { LocationPoint } from './location.js';

export interface JourneyContext {
  journeyId: string;
  pickupName: string;
  pickupFullAddress: string;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupPlaceId?: string | null;
  destinationName: string;
  destinationFullAddress: string;
  destinationLatitude: number;
  destinationLongitude: number;
  destinationPlaceId?: string | null;
  distanceKm: number;
  durationMinutes: number;
  selectedProvider?: ProviderId | null;
  selectedVehicleCategory?: RideCategory | null;
  providerProductId?: string | null;
  quoteId?: string | null;
  quoteExpiry?: string | null;
  createdAt: string;
}

export interface ProviderCapability {
  providerName: ProviderId;
  displayName: string;
  supportsLiveFares: boolean;
  supportsPickupPrefill: boolean;
  supportsDestinationPrefill: boolean;
  supportsVehicleSelection: boolean;
  supportsAllVehicleView: boolean;
  supportsNativeApp: boolean;
  supportsWebBooking: boolean;
  requiresPartnerApproval: boolean;
  integrationStatus: CapabilityIntegrationStatus;
  lastVerifiedAt: string;
  documentationReference: string;
  limitations?: string;
  supportedCategories: RideCategory[];
}

export interface BookingFallbackLinks {
  appDeepLink: string | null;
  webBookingUrl: string;
  androidPackageName: string | null;
  playStoreUrl: string | null;
}

export interface BookingRedirectRequest {
  journeyId?: string;
  searchId?: string;
  quoteId?: string;
  provider: ProviderId;
  bookingMode?: BookingMode;
  vehicleCategory?: RideCategory;
  category?: RideCategory;
  productId?: string | null;
  pickup: LocationPoint;
  destination: LocationPoint;
  distanceKm?: number;
  durationMinutes?: number;
  platform: 'web' | 'pwa' | 'android';
}

export interface BookingRedirectResponse {
  redirectId: string;
  journeyId: string | null;
  status: BookingRedirectStatus;
  provider: ProviderId;
  providerDisplayName: string;
  integrationStatus: CapabilityIntegrationStatus;
  bookingMode: BookingMode;
  bookingUrl: string;
  fallbackUrl: string;
  links: BookingFallbackLinks;
  passesPickupAndDestination: boolean;
  pickupTransferSupported: boolean;
  destinationTransferSupported: boolean;
  vehicleSelectionSupported: boolean;
  quoteFresh: boolean;
  quoteStatus: QuoteValidationStatus;
  userMessage: string;
  disclaimer: string;
  transferredFields: string[];
  missingFields: string[];
  recordedAt: string;
}
