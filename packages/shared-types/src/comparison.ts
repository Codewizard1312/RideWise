import type {
  IntegrationStatus,
  ProviderId,
  QuoteSource,
  RideCategory,
} from './enums.js';
import type { LocationPoint, RouteSummary } from './location.js';

export interface FareQuote {
  quoteId: string;
  provider: ProviderId;
  providerDisplayName: string;
  category: RideCategory;
  providerRideType: string;
  estimatedFareMin: number;
  estimatedFareMax: number;
  currency: 'INR';
  isDemo: boolean;
  quoteSource: QuoteSource;
  integrationStatus: IntegrationStatus;
  etaMinutes: number | null;
  estimatedDurationMinutes: number | null;
  distanceKm: number | null;
  quotedAt: string;
  expiresAt: string | null;
  bookingLinkAvailable: boolean;
  supportsRouteDeepLink: boolean;
  providerProductId?: string | null;
  notes?: string;
}

export interface SavingsSummary {
  category: RideCategory;
  cheapestQuoteId: string;
  cheapestProvider: ProviderId;
  cheapestFare: number;
  highestProvider: ProviderId;
  highestFare: number;
  savingsAmount: number;
  savingsPercentage: number;
  comparableQuoteCount: number;
  isDemoBased: boolean;
}

export interface CategoryComparisonGroup {
  category: RideCategory;
  quotes: FareQuote[];
  cheapestQuoteId: string | null;
  savings: SavingsSummary | null;
}

export interface ProviderInfo {
  provider: ProviderId;
  displayName: string;
  integrationStatus: IntegrationStatus;
  supportedCategories: RideCategory[];
  supportsDeepLink: boolean;
  supportsRouteDeepLink: boolean;
  officialWebsite: string;
}

export interface ProviderStatusSummary {
  provider: ProviderId;
  displayName: string;
  integrationStatus: IntegrationStatus;
  fareApiAvailable: boolean;
  deepLinkSupported: boolean;
  supportedCategories: RideCategory[];
  lastCheckedAt: string;
  message?: string;
}

export interface RideComparisonRequest {
  pickup: LocationPoint;
  destination: LocationPoint;
  categories: RideCategory[];
  includeDemoQuotes?: boolean;
}

export interface RideComparisonResponse {
  searchId: string;
  createdAt: string;
  market: 'IN';
  city: string;
  pickup: LocationPoint;
  destination: LocationPoint;
  route: RouteSummary;
  groups: CategoryComparisonGroup[];
  providerStatuses: ProviderStatusSummary[];
  containsDemoQuotes: boolean;
  disclaimer: string;
}
