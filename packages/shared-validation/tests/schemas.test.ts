import { describe, expect, it } from 'vitest';
import {
  bookingRedirectRequestSchema,
  rideComparisonRequestSchema,
  savedLocationCreateSchema,
} from '../src/schemas.js';

describe('rideComparisonRequestSchema', () => {
  const connaughtPlace = {
    label: 'Connaught Place',
    address: 'Connaught Place, New Delhi, Delhi 110001',
    coordinates: { latitude: 28.6315, longitude: 77.2167 },
    city: 'Delhi NCR',
  };

  const cyberHub = {
    label: 'DLF CyberHub',
    address: 'DLF Cyber City, Gurugram, Haryana 122002',
    coordinates: { latitude: 28.495, longitude: 77.0895 },
    city: 'Delhi NCR',
  };

  it('accepts valid comparison payload', () => {
    const parsed = rideComparisonRequestSchema.safeParse({
      pickup: connaughtPlace,
      destination: cyberHub,
      categories: ['bike', 'auto', 'mini'],
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects identical pickup and destination', () => {
    const parsed = rideComparisonRequestSchema.safeParse({
      pickup: connaughtPlace,
      destination: connaughtPlace,
      categories: ['bike'],
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects empty categories', () => {
    const parsed = rideComparisonRequestSchema.safeParse({
      pickup: connaughtPlace,
      destination: cyberHub,
      categories: [],
    });
    expect(parsed.success).toBe(false);
  });
});

describe('savedLocationCreateSchema', () => {
  it('validates a saved home location', () => {
    const parsed = savedLocationCreateSchema.safeParse({
      label: 'Home',
      tag: 'home',
      location: {
        label: 'Indirapuram',
        address: 'Indirapuram, Ghaziabad, UP 201014',
        coordinates: { latitude: 28.6415, longitude: 77.3714 },
      },
    });
    expect(parsed.success).toBe(true);
  });
});

describe('bookingRedirectRequestSchema', () => {
  it('rejects non-uuid searchId', () => {
    const parsed = bookingRedirectRequestSchema.safeParse({
      searchId: 'not-a-uuid',
      quoteId: 'quote-1',
      provider: 'rapido',
      category: 'bike',
      pickup: {
        label: 'A',
        address: 'Address A',
        coordinates: { latitude: 28.6315, longitude: 77.2167 },
      },
      destination: {
        label: 'B',
        address: 'Address B',
        coordinates: { latitude: 28.495, longitude: 77.0895 },
      },
      platform: 'web',
    });
    expect(parsed.success).toBe(false);
  });
});
