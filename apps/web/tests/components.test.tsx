import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { FareQuote } from '@ridewise/shared-types';
import { ComparisonCard } from '../src/components/ComparisonCard';
import { ProviderLogo } from '../src/components/ProviderLogo';
import { CATEGORY_META, formatInr } from '../src/lib/constants';

describe('Web formatting, ProviderLogo & ComparisonCard', () => {
  it('formats INR amounts cleanly', () => {
    expect(formatInr(48)).toBe('₹48');
    expect(formatInr(1250)).toBe('₹1,250');
    expect(CATEGORY_META.bike.label).toBe('Bike');
  });

  it('renders custom app logos for Uber, Ola, and Rapido', () => {
    const uberHtml = renderToStaticMarkup(<ProviderLogo provider="uber" />);
    const olaHtml = renderToStaticMarkup(<ProviderLogo provider="ola" />);
    const rapidoHtml = renderToStaticMarkup(<ProviderLogo provider="rapido" />);

    expect(uberHtml).toContain('Uber');
    expect(olaHtml).toContain('Ola Cabs');
    expect(rapidoHtml).toContain('Rapido Mobility');
  });

  it('visibly badges DEMO and CHEAPEST on demo winning quotes', () => {
    const quote: FareQuote = {
      quoteId: 'demo-rapido-bike-123',
      provider: 'rapido',
      providerDisplayName: 'Rapido',
      category: 'bike',
      providerRideType: 'Rapido Bike',
      estimatedFareMin: 48,
      estimatedFareMax: 52,
      currency: 'INR',
      isDemo: true,
      quoteSource: 'DEMO',
      integrationStatus: 'MOCK',
      etaMinutes: 3,
      estimatedDurationMinutes: 14,
      distanceKm: 4.1,
      quotedAt: '2026-12-10T06:00:00Z',
      expiresAt: '2026-12-10T06:05:00Z',
      bookingLinkAvailable: true,
      supportsRouteDeepLink: false,
    };

    const html = renderToStaticMarkup(
      <ComparisonCard
        quote={quote}
        searchId="search-1"
        isCheapest
        onBookNow={() => {}}
      />,
    );

    expect(html).toContain('Rapido Bike');
    expect(html).toContain('CHEAPEST');
    expect(html).toContain('DEMO');
    expect(html).toContain('₹48');
    expect(html).toContain('Book Now');
  });
});
