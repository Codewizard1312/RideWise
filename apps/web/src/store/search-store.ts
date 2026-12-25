import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  BookingRedirectResponse,
  FareQuote,
  JourneyContext,
  LocationPoint,
  ProviderCapability,
  ProviderId,
  RideCategory,
  RideComparisonResponse,
} from '@ridewise/shared-types';

export interface LocalRecentSearch {
  searchId: string;
  pickup: LocationPoint;
  destination: LocationPoint;
  categories: RideCategory[];
  createdAt: string;
}

export function buildJourneyContextFromComparison(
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

interface SearchState {
  pickup: LocationPoint | null;
  destination: LocationPoint | null;
  selectedCategories: RideCategory[];
  includeDemoQuotes: boolean;
  lastComparison: RideComparisonResponse | null;
  activeJourney: JourneyContext | null;
  lastRedirect: BookingRedirectResponse | null;
  providerCapabilities: Record<ProviderId, ProviderCapability> | null;
  recentSearches: LocalRecentSearch[];
  setPickup: (point: LocationPoint | null) => void;
  setDestination: (point: LocationPoint | null) => void;
  swapLocations: () => void;
  toggleCategory: (category: RideCategory) => void;
  setSelectedCategories: (categories: RideCategory[]) => void;
  setIncludeDemoQuotes: (include: boolean) => void;
  setLastComparison: (comparison: RideComparisonResponse) => void;
  setActiveJourneySelection: (quote: FareQuote | null) => void;
  setLastRedirect: (redirect: BookingRedirectResponse) => void;
  setProviderCapabilities: (caps: ProviderCapability[]) => void;
}

export const useSearchStore = create<SearchState>()(
  persist(
    (set, get) => ({
      pickup: {
        label: 'Connaught Place',
        address: 'Connaught Place, New Delhi, Delhi 110001',
        coordinates: { latitude: 28.6315, longitude: 77.2167 },
        placeId: 'ncr-connaught-place',
        city: 'Delhi NCR',
      },
      destination: {
        label: 'DLF CyberHub',
        address: 'DLF Cyber City, Phase 2, Gurugram, Haryana 122002',
        coordinates: { latitude: 28.495, longitude: 77.0895 },
        placeId: 'ncr-cyberhub-gurugram',
        city: 'Delhi NCR',
      },
      selectedCategories: ['bike', 'auto', 'mini'],
      includeDemoQuotes: true,
      lastComparison: null,
      activeJourney: null,
      lastRedirect: null,
      providerCapabilities: null,
      recentSearches: [],
      setPickup: (pickup) => set({ pickup }),
      setDestination: (destination) => set({ destination }),
      swapLocations: () => {
        const { pickup, destination } = get();
        set({ pickup: destination, destination: pickup });
      },
      toggleCategory: (category) => {
        const current = get().selectedCategories;
        if (current.includes(category)) {
          if (current.length === 1) return;
          set({ selectedCategories: current.filter((c) => c !== category) });
        } else {
          set({ selectedCategories: [...current, category] });
        }
      },
      setSelectedCategories: (selectedCategories) => set({ selectedCategories }),
      setIncludeDemoQuotes: (includeDemoQuotes) => set({ includeDemoQuotes }),
      setLastComparison: (comparison) => {
        const entry: LocalRecentSearch = {
          searchId: comparison.searchId,
          pickup: comparison.pickup,
          destination: comparison.destination,
          categories: comparison.groups.map((g) => g.category),
          createdAt: comparison.createdAt,
        };
        const deduped = get().recentSearches.filter(
          (r) => r.searchId !== comparison.searchId,
        );
        set({
          pickup: comparison.pickup,
          destination: comparison.destination,
          lastComparison: comparison,
          activeJourney: buildJourneyContextFromComparison(comparison),
          recentSearches: [entry, ...deduped].slice(0, 8),
        });
      },
      setActiveJourneySelection: (quote) => {
        const comp = get().lastComparison;
        if (comp) {
          set({
            activeJourney: buildJourneyContextFromComparison(comp, quote),
          });
          return;
        }
        const cur = get().activeJourney;
        if (cur) {
          set({
            activeJourney: {
              ...cur,
              selectedProvider: quote?.provider ?? null,
              selectedVehicleCategory: quote?.category ?? null,
              providerProductId: quote?.providerProductId ?? null,
              quoteId: quote?.quoteId ?? null,
              quoteExpiry: quote?.expiresAt ?? null,
            },
          });
        }
      },
      setLastRedirect: (lastRedirect) => set({ lastRedirect }),
      setProviderCapabilities: (caps) => {
        const mapped = caps.reduce(
          (acc, item) => {
            acc[item.providerName] = item;
            return acc;
          },
          {} as Record<ProviderId, ProviderCapability>,
        );
        set({ providerCapabilities: mapped });
      },
    }),
    {
      name: 'ridewise-search',
    },
  ),
);
