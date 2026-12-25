import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { FareQuote, ProviderCapability } from '@ridewise/shared-types';
import { ComparisonCard } from '../src/components/ComparisonCard';
import { ProviderLogo } from '../src/components/ProviderLogo';
import { formatJourneyDetailsText, getProviderUiActions } from '../src/lib/booking-handoff';
import { CATEGORY_META, formatInr } from '../src/lib/constants';
import { useSearchStore } from '../src/store/search-store';

describe('Web formatting, official ProviderLogo, capability cards & JourneyContext', () => {
  it('formats INR amounts cleanly', () => {
    expect(formatInr(48)).toBe('₹48');
    expect(formatInr(1250)).toBe('₹1,250');
    expect(CATEGORY_META.bike.label).toBe('Bike');
  });

  it('renders genuine official SVG brand assets for Uber, Ola, and Rapido', () => {
    const uberHtml = renderToStaticMarkup(<ProviderLogo provider="uber" />);
    const olaHtml = renderToStaticMarkup(<ProviderLogo provider="ola" />);
    const rapidoHtml = renderToStaticMarkup(<ProviderLogo provider="rapido" />);

    expect(uberHtml).toContain('/assets/providers/uber.svg');
    expect(uberHtml).toContain('Uber official logo');
    expect(uberHtml).toContain('Uber');

    expect(olaHtml).toContain('/assets/providers/ola.svg');
    expect(olaHtml).toContain('Ola official logo');
    expect(olaHtml).toContain('Ola Cabs');

    expect(rapidoHtml).toContain('/assets/providers/rapido.svg');
    expect(rapidoHtml).toContain('Rapido official logo');
    expect(rapidoHtml).toContain('Rapido Mobility');
  });

  it('renders capability-driven buttons for FULL_JOURNEY_TRANSFER vs PARTNER_APPROVAL_REQUIRED', () => {
    const uberQuote: FareQuote = {
      quoteId: 'demo-uber-mini-123',
      provider: 'uber',
      providerDisplayName: 'Uber',
      category: 'mini',
      providerRideType: 'Uber Go',
      estimatedFareMin: 185,
      estimatedFareMax: 210,
      currency: 'INR',
      isDemo: true,
      quoteSource: 'DEMO',
      integrationStatus: 'MOCK',
      etaMinutes: 4,
      estimatedDurationMinutes: 22,
      distanceKm: 11.2,
      quotedAt: '2026-12-25T10:00:00Z',
      expiresAt: '2026-12-25T10:05:00Z',
      bookingLinkAvailable: true,
      supportsRouteDeepLink: true,
    };

    const uberCap: ProviderCapability = {
      providerName: 'uber',
      displayName: 'Uber',
      supportsLiveFares: false,
      supportsPickupPrefill: true,
      supportsDestinationPrefill: true,
      supportsVehicleSelection: true,
      supportsAllVehicleView: true,
      supportsNativeApp: true,
      supportsWebBooking: true,
      requiresPartnerApproval: true,
      integrationStatus: 'FULL_JOURNEY_TRANSFER',
      lastVerifiedAt: '2026-12-25T00:00:00Z',
      documentationReference: 'https://developer.uber.com/',
      supportedCategories: ['bike', 'auto', 'mini', 'sedan', 'suv'],
    };

    const uberHtml = renderToStaticMarkup(
      <ComparisonCard
        quote={uberQuote}
        searchId="search-uber-1"
        isCheapest={false}
        capability={uberCap}
        onBookNow={() => {}}
      />,
    );

    expect(uberHtml).toContain('Book Selected Ride');
    expect(uberHtml).toContain('View All Rides');
    expect(uberHtml).toContain('Auto Prefill');

    const rapidoQuote: FareQuote = {
      ...uberQuote,
      quoteId: 'demo-rapido-bike-123',
      provider: 'rapido',
      providerDisplayName: 'Rapido',
      category: 'bike',
      providerRideType: 'Rapido Bike',
      estimatedFareMin: 48,
      estimatedFareMax: 52,
      supportsRouteDeepLink: false,
    };

    const rapidoHtml = renderToStaticMarkup(
      <ComparisonCard
        quote={rapidoQuote}
        searchId="search-rapido-1"
        isCheapest
        onBookNow={() => {}}
      />,
    );

    expect(rapidoHtml).toContain('Rapido Bike');
    expect(rapidoHtml).toContain('CHEAPEST');
    expect(rapidoHtml).toContain('DEMO');
    expect(rapidoHtml).toContain('₹48');
    expect(rapidoHtml).toContain('Open Rapido');
    expect(rapidoHtml).toContain('Manual Route Entry');
  });

  it('persists centralized JourneyContext and formats copy fallback cleanly', () => {
    const store = useSearchStore.getState();
    store.setLastComparison({
      searchId: '11111111-1111-4111-8111-111111111111',
      createdAt: '2026-12-25T10:00:00Z',
      market: 'IN',
      city: 'Delhi NCR',
      pickup: {
        label: 'Khanpur',
        address: 'Khanpur, New Delhi, Delhi 110062',
        coordinates: { latitude: 28.5136, longitude: 77.2329 },
        city: 'Delhi NCR',
      },
      destination: {
        label: 'India Gate',
        address: 'India Gate, Kartavya Path, New Delhi, Delhi 110001',
        coordinates: { latitude: 28.6129, longitude: 77.2295 },
        city: 'Delhi NCR',
      },
      route: {
        distanceMeters: 12100,
        distanceKm: 12.1,
        durationSeconds: 1800,
        durationMinutes: 30,
        source: 'ESTIMATED_FALLBACK',
      },
      groups: [],
      providerStatuses: [],
      containsDemoQuotes: false,
      disclaimer: 'Test disclaimer',
    });

    const journey = useSearchStore.getState().activeJourney;
    expect(journey).not.toBeNull();
    expect(journey?.pickupName).toBe('Khanpur');
    expect(journey?.destinationName).toBe('India Gate');
    expect(journey?.distanceKm).toBe(12.1);

    const copiedText = formatJourneyDetailsText(journey!);
    expect(copiedText).toContain('Khanpur (Khanpur, New Delhi, Delhi 110062)');
    expect(copiedText).toContain('India Gate (India Gate, Kartavya Path, New Delhi, Delhi 110001)');

    const olaActions = getProviderUiActions('ola', null);
    expect(olaActions.primaryLabel).toBe('Open Ola');
    expect(olaActions.supportsDirectTransfer).toBe(false);
  });
});
