import type { BookingRedirectStatus, ProviderId, RideCategory } from './enums.js';
import type { LocationPoint } from './location.js';

export interface BookingFallbackLinks {
  appDeepLink: string | null;
  webBookingUrl: string;
  androidPackageName: string | null;
  playStoreUrl: string | null;
}

export interface BookingRedirectRequest {
  searchId: string;
  quoteId: string;
  provider: ProviderId;
  category: RideCategory;
  pickup: LocationPoint;
  destination: LocationPoint;
  platform: 'web' | 'pwa' | 'android';
}

export interface BookingRedirectResponse {
  redirectId: string;
  status: BookingRedirectStatus;
  provider: ProviderId;
  providerDisplayName: string;
  links: BookingFallbackLinks;
  passesPickupAndDestination: boolean;
  quoteFresh: boolean;
  disclaimer: string;
  recordedAt: string;
}
