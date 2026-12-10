import { RideWiseApiClient } from '@ridewise/api-client';
import { useAuthStore } from '@/store/auth-store';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export const ridewiseApi = new RideWiseApiClient({
  baseUrl: API_BASE_URL,
  getAccessToken: () => useAuthStore.getState().token,
  timeoutMs: 12_000,
});
