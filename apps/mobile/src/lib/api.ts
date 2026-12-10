import { RideWiseApiClient } from '@ridewise/api-client';
import { useMobileStore } from '../store/mobile-store';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8000/api/v1';

export const mobileApi = new RideWiseApiClient({
  baseUrl: API_BASE_URL,
  getAccessToken: () => useMobileStore.getState().token,
  timeoutMs: 12_000,
});
