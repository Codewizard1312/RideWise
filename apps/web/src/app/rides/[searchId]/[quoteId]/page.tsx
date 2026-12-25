'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Clock, MapPin, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ProviderLogo } from '@/components/ProviderLogo';
import { ComparisonSkeleton, ErrorState } from '@/components/States';
import { ridewiseApi } from '@/lib/api';
import { getProviderUiActions } from '@/lib/booking-handoff';
import { CATEGORY_META, formatInr } from '@/lib/constants';
import { useSearchStore } from '@/store/search-store';

export default function RideDetailsPage() {
  const params = useParams<{ searchId: string; quoteId: string }>();
  const router = useRouter();
  const { lastComparison, providerCapabilities, setActiveJourneySelection, setLastRedirect } = useSearchStore();
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ['comparison', params.searchId],
    queryFn: () => ridewiseApi.getRideComparison(params.searchId),
    initialData:
      lastComparison?.searchId === params.searchId ? lastComparison : undefined,
  });

  const quote = useMemo(() => {
    for (const g of query.data?.groups ?? []) {
      const match = g.quotes.find((q) => q.quoteId === params.quoteId);
      if (match) return match;
    }
    return null;
  }, [query.data, params.quoteId]);

  const handleBook = async (bookingMode: 'selected_vehicle' | 'view_all' = 'selected_vehicle') => {
    if (!query.data || !quote) return;
    setBusy(true);
    setActiveJourneySelection(quote);
    try {
      const redirect = await ridewiseApi.createBookingRedirect({
        journeyId: query.data.searchId,
        searchId: query.data.searchId,
        quoteId: quote.quoteId,
        provider: quote.provider,
        bookingMode,
        vehicleCategory: quote.category,
        category: quote.category,
        productId: quote.providerProductId ?? undefined,
        pickup: query.data.pickup,
        destination: query.data.destination,
        distanceKm: query.data.route.distanceKm,
        durationMinutes: query.data.route.durationMinutes,
        platform: 'web',
      });
      setLastRedirect(redirect);
      router.push('/booking');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href={`/compare/${encodeURIComponent(params.searchId)}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-purple dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to comparison
        </Link>

        <div className="mt-6">
          {query.isLoading && <ComparisonSkeleton />}
          {!query.isLoading && !quote && (
            <ErrorState
              title="Quote not found or expired"
              message="Quotes expire quickly. Run a fresh fare comparison to view active rides."
            />
          )}

          {query.data && quote && (
            <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3.5">
                  <ProviderLogo provider={quote.provider} size="lg" showName={false} />
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-purpleLight">
                      {quote.providerDisplayName} · {CATEGORY_META[quote.category].label}
                    </span>
                    <h1 className="mt-0.5 text-2xl font-extrabold text-brand-navy dark:text-white">
                      {quote.providerRideType}
                    </h1>
                  </div>
                </div>
                {quote.isDemo && (
                  <span className="rounded-full border border-amber-400/60 bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-900">
                    DEMO ESTIMATE
                  </span>
                )}
              </div>

              <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-5 dark:bg-slate-950 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Estimated Fare</p>
                  <p className="mt-1 text-2xl font-extrabold text-brand-navy dark:text-white">
                    {quote.quoteSource === 'LINK_ONLY'
                      ? 'Check in App'
                      : `${formatInr(quote.estimatedFareMin)} – ${formatInr(quote.estimatedFareMax)}`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pickup ETA</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-lg font-bold">
                    <Clock className="h-4 w-4 text-brand-purpleLight" />
                    {quote.etaMinutes !== null ? `${quote.etaMinutes} min` : 'In provider app'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Route Distance</p>
                  <p className="mt-1 text-lg font-bold">
                    {query.data.route.distanceKm} km (~{query.data.route.durationMinutes} min)
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 text-brand-purpleLight" />
                  <div>
                    <p className="font-semibold">Pickup: {query.data.pickup.label}</p>
                    <p className="text-xs text-slate-500">{query.data.pickup.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 text-brand-green" />
                  <div>
                    <p className="font-semibold">Drop: {query.data.destination.label}</p>
                    <p className="text-xs text-slate-500">{query.data.destination.address}</p>
                  </div>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200 pt-5 text-xs dark:border-slate-800">
                <div>
                  <dt className="text-slate-500">Quote Source</dt>
                  <dd className="font-semibold">{quote.quoteSource}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Integration Status</dt>
                  <dd className="font-semibold">{quote.integrationStatus}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Route Pre-fill Support</dt>
                  <dd className="font-semibold">
                    {quote.supportsRouteDeepLink ? 'Pickup & Drop supported' : 'Opens provider app'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Quote Expiry</dt>
                  <dd className="font-semibold">
                    {quote.expiresAt
                      ? new Date(quote.expiresAt).toLocaleTimeString()
                      : 'N/A (Link-Only)'}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-100 p-3.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-purpleLight" />
                <span>
                  RideWise does not process payments or confirm rides directly. Tapping Book Now redirects you to {quote.providerDisplayName}&apos;s official booking experience.
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {(() => {
                  const cap = providerCapabilities?.[quote.provider] ?? null;
                  const actions = getProviderUiActions(quote.provider, cap);
                  return (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleBook('selected_vehicle')}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-green py-3.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
                      >
                        {actions.primaryLabel}
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                      {actions.secondaryLabel && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleBook('view_all')}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white py-3.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        >
                          {actions.secondaryLabel} in {quote.providerDisplayName}
                          <ArrowUpRight className="h-4 w-4" />
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
