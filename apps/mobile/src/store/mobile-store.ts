import { create } from 'zustand';
import type {
  BookingRedirectResponse,
  FareQuote,
  LocationPoint,
  RideCategory,
  RideComparisonResponse,
  UserProfile,
} from '@ridewise/shared-types';

interface MobileState {
  hasOnboarded: boolean;
  token: string | null;
  user: UserProfile | null;
  pickup: LocationPoint;
  destination: LocationPoint;
  selectedCategories: RideCategory[];
  includeDemoQuotes: boolean;
  lastComparison: RideComparisonResponse | null;
  selectedQuote: FareQuote | null;
  lastRedirect: BookingRedirectResponse | null;
  setOnboarded: (done: boolean) => void;
  setSession: (token: string, user: UserProfile) => void;
  logout: () => void;
  setPickup: (point: LocationPoint) => void;
  setDestination: (point: LocationPoint) => void;
  swapLocations: () => void;
  toggleCategory: (cat: RideCategory) => void;
  setIncludeDemoQuotes: (val: boolean) => void;
  setLastComparison: (comp: RideComparisonResponse) => void;
  setSelectedQuote: (quote: FareQuote | null) => void;
  setLastRedirect: (redirect: BookingRedirectResponse | null) => void;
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
  selectedQuote: null,
  lastRedirect: null,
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
  setLastComparison: (lastComparison) => set({ lastComparison }),
  setSelectedQuote: (selectedQuote) => set({ selectedQuote }),
  setLastRedirect: (lastRedirect) => set({ lastRedirect }),
}));
