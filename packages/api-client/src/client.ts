import type {
  AdminOverview,
  ApiErrorResponse,
  AuthTokenResponse,
  AutocompleteSuggestion,
  BookingRedirectRequest,
  BookingRedirectResponse,
  HealthResponse,
  LocationPoint,
  ProviderCapability,
  ProviderInfo,
  ProviderStatusSummary,
  RideComparisonRequest,
  RideComparisonResponse,
  SavedLocation,
  SearchHistoryItem,
  UserPreferences,
  UserProfile,
} from '@ridewise/shared-types';
import {
  bookingRedirectRequestSchema,
  rideComparisonRequestSchema,
  savedLocationCreateSchema,
  userPreferencesUpdateSchema,
  userProfileUpdateSchema,
} from '@ridewise/shared-validation';
import { RideWiseApiError } from './errors.js';

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => Promise<string | null> | string | null;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class RideWiseApiClient {
  private readonly baseUrl: string;
  private readonly getAccessToken?: ApiClientConfig['getAccessToken'];
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getAccessToken = config.getAccessToken;
    this.timeoutMs = config.timeoutMs ?? 10_000;
    this.fetchImpl =
      config.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const headers = new Headers(init.headers);
      if (!headers.has('Content-Type') && init.body) {
        headers.set('Content-Type', 'application/json');
      }

      const token = this.getAccessToken
        ? await this.getAccessToken()
        : null;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const isJson = contentType.includes('application/json');
      const payload = isJson ? await response.json() : null;

      if (!response.ok) {
        const apiErr = (payload ?? {}) as Partial<ApiErrorResponse>;
        throw new RideWiseApiError({
          message:
            apiErr.error?.message ??
            `Request failed with status ${response.status}`,
          statusCode: response.status,
          code: apiErr.error?.code ?? 'HTTP_ERROR',
          requestId: apiErr.error?.requestId,
          details: apiErr.error?.details,
        });
      }

      return payload as T;
    } catch (error) {
      if (error instanceof RideWiseApiError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new RideWiseApiError({
          message: 'Request timed out',
          statusCode: 408,
          code: 'REQUEST_TIMEOUT',
        });
      }
      throw new RideWiseApiError({
        message:
          error instanceof Error ? error.message : 'Network request failed',
        statusCode: 0,
        code: 'NETWORK_ERROR',
      });
    } finally {
      clearTimeout(timer);
    }
  }

  getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/health');
  }

  register(payload: {
    email: string;
    password: string;
    fullName?: string;
  }): Promise<AuthTokenResponse> {
    return this.request<AuthTokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  login(payload: {
    email: string;
    password: string;
  }): Promise<AuthTokenResponse> {
    return this.request<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  requestPasswordReset(email: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/password-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  autocompleteLocations(
    query: string,
  ): Promise<{ suggestions: AutocompleteSuggestion[] }> {
    return this.request<{ suggestions: AutocompleteSuggestion[] }>(
      `/locations/autocomplete?q=${encodeURIComponent(query)}`,
    );
  }

  reverseGeocode(lat: number, lng: number): Promise<LocationPoint> {
    return this.request<LocationPoint>(
      `/locations/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
    );
  }

  compareRides(
    payload: RideComparisonRequest,
  ): Promise<RideComparisonResponse> {
    const validated = rideComparisonRequestSchema.parse(payload);
    return this.request<RideComparisonResponse>('/rides/compare', {
      method: 'POST',
      body: JSON.stringify(validated),
    });
  }

  getRideComparison(searchId: string): Promise<RideComparisonResponse> {
    return this.request<RideComparisonResponse>(
      `/rides/${encodeURIComponent(searchId)}`,
    );
  }

  getRideHistory(): Promise<{ items: SearchHistoryItem[] }> {
    return this.request<{ items: SearchHistoryItem[] }>('/rides/history');
  }

  getProviders(): Promise<{ providers: ProviderInfo[] }> {
    return this.request<{ providers: ProviderInfo[] }>('/providers');
  }

  getProvidersStatus(): Promise<{ providers: ProviderStatusSummary[] }> {
    return this.request<{ providers: ProviderStatusSummary[] }>(
      '/providers/status',
    );
  }

  getProviderCapabilities(): Promise<{ providers: ProviderCapability[] }> {
    return this.request<{ providers: ProviderCapability[] }>(
      '/providers/capabilities',
    );
  }

  createBookingRedirect(
    payload: BookingRedirectRequest,
  ): Promise<BookingRedirectResponse> {
    const validated = bookingRedirectRequestSchema.parse(payload);
    return this.request<BookingRedirectResponse>('/bookings/redirect', {
      method: 'POST',
      body: JSON.stringify(validated),
    });
  }

  getFavouriteLocations(): Promise<{ items: SavedLocation[] }> {
    return this.request<{ items: SavedLocation[] }>('/locations/favourites');
  }

  createFavouriteLocation(payload: {
    label: string;
    tag: 'home' | 'work' | 'other';
    location: SavedLocation['location'];
  }): Promise<SavedLocation> {
    const validated = savedLocationCreateSchema.parse(payload);
    return this.request<SavedLocation>('/locations/favourites', {
      method: 'POST',
      body: JSON.stringify(validated),
    });
  }

  deleteFavouriteLocation(id: string): Promise<{ deleted: boolean }> {
    return this.request<{ deleted: boolean }>(
      `/locations/favourites/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  }

  getProfile(): Promise<UserProfile> {
    return this.request<UserProfile>('/users/profile');
  }

  updateProfile(payload: {
    fullName?: string | null;
    phoneNumber?: string | null;
    defaultCity?: string;
  }): Promise<UserProfile> {
    const validated = userProfileUpdateSchema.parse(payload);
    return this.request<UserProfile>('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify(validated),
    });
  }

  getPreferences(): Promise<UserPreferences> {
    return this.request<UserPreferences>('/users/preferences');
  }

  updatePreferences(payload: {
    theme?: 'light' | 'dark' | 'system';
    preferredCategories?: UserPreferences['preferredCategories'];
    showDemoQuotes?: boolean;
    defaultPickupLocationId?: string | null;
  }): Promise<UserPreferences> {
    const validated = userPreferencesUpdateSchema.parse(payload);
    return this.request<UserPreferences>('/users/preferences', {
      method: 'PATCH',
      body: JSON.stringify(validated),
    });
  }

  deleteAccount(): Promise<{ deleted: boolean }> {
    return this.request<{ deleted: boolean }>('/users/account', {
      method: 'DELETE',
    });
  }

  getAdminOverview(): Promise<AdminOverview> {
    return this.request<AdminOverview>('/admin/overview');
  }
}
