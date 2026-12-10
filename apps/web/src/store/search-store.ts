import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  BookingRedirectResponse,
  LocationPoint,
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

interface SearchState {
  pickup: LocationPoint | null;
  destination: LocationPoint | null;
  selectedCategories: RideCategory[];
  includeDemoQuotes: boolean;
  lastComparison: RideComparisonResponse | null;
  lastRedirect: BookingRedirectResponse | null;
  recentSearches: LocalRecentSearch[];
  setPickup: (point: LocationPoint | null) => void;
  setDestination: (point: LocationPoint | null) => void;
  swapLocations: () => void;
  toggleCategory: (category: RideCategory) => void;
  setSelectedCategories: (categories: RideCategory[]) => void;
  setIncludeDemoQuotes: (include: boolean) => void;
  setLastComparison: (comparison: RideComparisonResponse) => void;
  setLastRedirect: (redirect: BookingRedirectResponse) => void;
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
      lastRedirect: null,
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
          lastComparison: comparison,
          recentSearches: [entry, ...deduped].slice(0, 8),
        });
      },
      setLastRedirect: (lastRedirect) => set({ lastRedirect }),
    }),
    {
      name: 'ridewise-search',
    },
  ),
);
