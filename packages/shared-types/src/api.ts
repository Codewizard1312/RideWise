import type { ProviderStatusSummary } from './comparison.js';
import type { RideCategory } from './enums.js';
import type { LocationPoint } from './location.js';
import type { UserPreferences, UserProfile } from './user.js';

export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: ApiErrorDetail[];
  };
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: 'bearer';
  user: UserProfile;
}

export interface AutocompleteSuggestion {
  placeId: string;
  label: string;
  address: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  city: string;
}

export interface AdminOverview {
  totalRegisteredUsers: number;
  totalRideComparisons: number;
  totalBookingRedirects: number;
  popularDestinations: Array<{ destination: string; count: number }>;
  popularCategories: Array<{ category: RideCategory | string; count: number }>;
  quoteDistribution: Record<string, number>;
  providerStatuses: ProviderStatusSummary[];
  apiHealth: {
    status: string;
    errorRatePercent: number;
    database: string;
  };
  recentActivity: Array<{
    searchId: string;
    route: string;
    categories: string[];
    isGuest: boolean;
    createdAt: string;
  }>;
}

export type { LocationPoint, UserPreferences };
