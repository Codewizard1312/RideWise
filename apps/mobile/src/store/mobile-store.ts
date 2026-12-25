import { create } from 'zustand';
import type {
  BookingRedirectResponse,
  FareQuote,
  JourneyContext,
  LocationPoint,
  ProviderCapability,
  ProviderId,
  RideCategory,
  RideComparisonResponse,
  UserProfile,
} from '@ridewise/shared-types';

export function buildMobileJourneyContext(
  comparison: RideComparisonResponse,
  quote?: FareQuote | null,
): JourneyContext {
  return {
    journeyId: comparison.searchId,
    pickupName: comparison.pickup.label,
    pickupFullAddress: comparison.pickup.address,
    pickupLatitude: comparison.pickup.coordinates.latitude,
    pickupLongitude: comparison.pickup.coordinates.longitude,
    pickupPlaceId: comparison.pickup.placeId ?? null,
    destinationName: comparison.destination.label,
    destinationFullAddress: comparison.destination.address,
    destinationLatitude: comparison.destination.coordinates.latitude,
    destinationLongitude: comparison.destination.coordinates.longitude,
    destinationPlaceId: comparison.destination.placeId ?? null,
    distanceKm: comparison.route.distanceKm,
    durationMinutes: comparison.route.durationMinutes,
    selectedProvider: quote?.provider ?? null,
    selectedVehicleCategory: quote?.category ?? null,
    providerProductId: quote?.providerProductId ?? null,
    quoteId: quote?.quoteId ?? null,
    quoteExpiry: quote?.expiresAt ?? null,
    createdAt: comparison.createdAt,
  };
}

interface MobileState {
  hasOnboarded: boolean;
  token: string | null;
  user: UserProfile | null;
  pickup: LocationPoint;
  destination: LocationPoint;
  selectedCategories: RideCategory[];
  includeDemoQuotes: boolean;
  lastComparison: RideComparisonResponse | null;
  activeJourney: JourneyContext | null;
  selectedQuote: FareQuote | null;
  lastRedirect: BookingRedirectResponse | null;
  providerCapabilities: Partial<Record<ProviderId, ProviderCapability>>;
  lastResumeTimestamp: string | null;
  setOnboarded: (done: boolean) => void;
  setSession: (token: string, user: UserProfile) => void;
  logout: () => void;
  setPickup: (point: LocationPoint) => void;
  setDestination: (point: LocationPoint) => void;
  swapLocations: () => void;
  toggleCategory: (cat: RideCategory) => void;
  setIncludeDemoQuotes: (val: boolean) => void;
  setLastComparison: (comp: RideComparisonResponse) => void;
  setActiveJourneySelection: (quote: FareQuote | null) => void;
  setSelectedQuote: (quote: FareQuote | null) => void;
  setLastRedirect: (redirect: BookingRedirectResponse | null) => void;
  setProviderCapabilities: (caps: ProviderCapability[]) => void;
  markAppResumed: (isoTime: string) => void;
}

export const useMobileStore = create<MobileState>((set, get) => ({
  hasOnboarded: false,
  token: null,
  user: null,
  pickup: {
    label: 'Connaught Place',
    address: 'Connaught Place, New Delhi, Delhi 110001',
    coordinates: { latitude: 28.6315, longitude: 77.2167 },
    city: 'Delhi NCR',
  },
  destination: {
    label: 'DLF CyberHub',
    address: 'DLF Cyber City, Phase 2, Gurugram, Haryana 122002',
    coordinates: { latitude: 28.495, longitude: 77.0895 },
    city: 'Delhi NCR',
  },
  selectedCategories: ['bike', 'auto', 'mini'],
  includeDemoQuotes: true,
  lastComparison: null,
  activeJourney: null,
  selectedQuote: null,
  lastRedirect: null,
  providerCapabilities: {},
  lastResumeTimestamp: null,
  setOnboarded: (hasOnboarded) => set({ hasOnboarded }),
  setSession: (token, user) => set({ token, user }),
  logout: () => set({ token: null, user: null }),
  setPickup: (pickup) => set({ pickup }),
  setDestination: (destination) => set({ destination }),
  swapLocations: () => {
    const { pickup, destination } = get();
    set({ pickup: destination, destination: pickup });
  },
  toggleCategory: (cat) => {
    const cur = get().selectedCategories;
    if (cur.includes(cat)) {
      if (cur.length === 1) return;
      set({ selectedCategories: cur.filter((c) => c !== cat) });
    } else {
      set({ selectedCategories: [...cur, cat] });
    }
  },
  setIncludeDemoQuotes: (includeDemoQuotes) => set({ includeDemoQuotes }),
  setLastComparison: (lastComparison) =>
    set({
      pickup: lastComparison.pickup,
      destination: lastComparison.destination,
      lastComparison,
      activeJourney: buildMobileJourneyContext(lastComparison),
    }),
  setActiveJourneySelection: (quote) => {
    const comp = get().lastComparison;
    if (comp) {
      set({
        selectedQuote: quote,
        activeJourney: buildMobileJourneyContext(comp, quote),
      });
    } else {
      set({ selectedQuote: quote });
    }
  },
  setSelectedQuote: (selectedQuote) => set({ selectedQuote }),
  setLastRedirect: (lastRedirect) => set({ lastRedirect }),
  setProviderCapabilities: (caps) => {
    const map: Partial<Record<ProviderId, ProviderCapability>> = {};
    for (const c of caps) {
      map[c.providerName] = c;
    }
    set({ providerCapabilities: map });
  },
  markAppResumed: (lastResumeTimestamp) => set({ lastResumeTimestamp }),
}));
