export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface LocationPoint {
  label: string;
  address: string;
  coordinates: Coordinates;
  placeId?: string;
  city?: string;
}

export interface RouteSummary {
  distanceMeters: number;
  distanceKm: number;
  durationSeconds: number;
  durationMinutes: number;
  encodedPolyline?: string;
  source: 'GOOGLE_ROUTES' | 'ESTIMATED_FALLBACK';
}
