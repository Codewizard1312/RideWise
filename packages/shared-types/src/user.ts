import type { RideCategory, ThemeMode } from './enums.js';
import type { LocationPoint } from './location.js';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  phoneNumber: string | null;
  avatarUrl: string | null;
  role: 'user' | 'admin';
  defaultCity: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  userId: string;
  theme: ThemeMode;
  preferredCategories: RideCategory[];
  showDemoQuotes: boolean;
  defaultPickupLocationId: string | null;
  updatedAt: string;
}

export interface SavedLocation {
  id: string;
  userId: string;
  label: string;
  tag: 'home' | 'work' | 'other';
  location: LocationPoint;
  createdAt: string;
  updatedAt: string;
}

export interface SearchHistoryItem {
  searchId: string;
  pickup: LocationPoint;
  destination: LocationPoint;
  categories: RideCategory[];
  cheapestProvider: string | null;
  cheapestFare: number | null;
  potentialSavings: number | null;
  createdAt: string;
}
