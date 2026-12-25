'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  BookingMode,
  FareQuote,
  ProviderCapability,
  ProviderId,
  RideCategory,
} from '@ridewise/shared-types';
import { ComparisonCard } from '@/components/ComparisonCard';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ProviderLogo } from '@/components/ProviderLogo';
import { RouteMapPreview } from '@/components/RouteMapPreview';
import { ComparisonSkeleton, EmptyState, ErrorState } from '@/components/States';
import { ridewiseApi } from '@/lib/api';
import { getProviderUiActions } from '@/lib/booking-handoff';
import { CATEGORY_META, formatInr } from '@/lib/constants';
import { useSearchStore } from '@/store/search-store';

export default function ComparisonResultsPage() {
  const params = useParams<{ searchId: string }>();
  const router = useRouter();
  const searchId = params.searchId;

  const {
    lastComparison,
    providerCapabilities,
    setLastComparison,
    setActiveJourneySelection,
    setLastRedirect,
    setProviderCapabilities,
  } = useSearchStore();
  const [selectedCategory, setSelectedCategory] = useState<RideCategory | null>(null);
  const [sortBy, setSortBy] = useState<'fare' | 'eta'>('fare');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['comparison', searchId],
    queryFn: () => ridewiseApi.getRideComparison(searchId),
    initialData:
      lastComparison?.searchId === searchId ? lastComparison : undefined,
  });

  const capQuery = useQuery({
    queryKey: ['provider-capabilities'],
    queryFn: () => ridewiseApi.getProviderCapabilities(),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (query.data) {
      setLastComparison(query.data);
    }
  }, [query.data, setLastComparison]);

  useEffect(() => {
    if (capQuery.data?.providers) {
      setProviderCapabilities(capQuery.data.providers);
    }
  }, [capQuery.data, setProviderCapabilities]);

  const capabilityMap = useMemo(() => {
    const map: Partial<Record<ProviderId, ProviderCapability>> = {
      ...(providerCapabilities ?? {}),
    };
    for (const item of capQuery.data?.providers ?? []) {
      map[item.providerName] = item;
    }
    return map;
  }, [providerCapabilities, capQuery.data]);

  const activeGroup = useMemo(() => {
    const groups = query.data?.groups ?? [];
    if (!groups.length) return null;
    if (selectedCategory) {
      return groups.find((g) => g.category === selectedCategory) ?? groups[0];
    }
    return groups[0];
  }, [query.data, selectedCategory]);

  const sortedQuotes = useMemo(() => {
    if (!activeGroup) return [];
    const copy = [...activeGroup.quotes];
    copy.sort((a, b) => {
      if (a.quoteSource === 'LINK_ONLY' && b.quoteSource !== 'LINK_ONLY') return 1;
      if (b.quoteSource === 'LINK_ONLY' && a.quoteSource !== 'LINK_ONLY') return -1;
      if (sortBy === 'eta') {
        return (a.etaMinutes ?? 999) - (b.etaMinutes ?? 999);
      }
      return a.estimatedFareMin - b.estimatedFareMin;
    });
    return copy;
  }, [activeGroup, sortBy]);

  const handleBookNow = async (
    quote: FareQuote,
    bookingMode: BookingMode = 'selected_vehicle',
  ) => {
    if (!query.data) return;
    setBookingBusy(true);
    setBookingError(null);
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
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : 'Unable to generate provider redirect.',
      );
    } finally {
      setBookingBusy(false);
    }
  };

  const handleOpenAllVehicles = async (provider: ProviderId) => {
    if (!query.data) return;
    setBookingBusy(true);
    setBookingError(null);
    try {
      const redirect = await ridewiseApi.createBookingRedirect({
        journeyId: query.data.searchId,
        searchId: query.data.searchId,
        provider,
        bookingMode: 'view_all',
        pickup: query.data.pickup,
        destination: query.data.destination,
        distanceKm: query.data.route.distanceKm,
        durationMinutes: query.data.route.durationMinutes,
        platform: 'web',
      });
      setLastRedirect(redirect);
      router.push('/booking');
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : 'Unable to open provider view-all flow.',
      );
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-purple dark:text-slate-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Modify search
          </Link>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4 text-slate-400" />
            <select
              aria-label="Sort results"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'fare' | 'eta')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="fare">Sort: Lowest Fare</option>
              <option value="eta">Sort: Fastest ETA</option>
            </select>
          </div>
        </div>

        {query.isLoading && <ComparisonSkeleton />}

        {query.isError && (
          <ErrorState
            message={
              query.error instanceof Error
                ? query.error.message
                : 'Failed to load fare comparison.'
            }
            onRetry={() => query.refetch()}
          />
        )}

        {query.data && (
          <div className="space-y-6">
            {query.data.containsDemoQuotes && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <span className="font-bold uppercase">DEMO Pricing Active: </span>
                  {query.data.disclaimer}
                </div>
              </div>
            )}

            {bookingError && (
              <ErrorState title="Redirection Notice" message={bookingError} />
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-8">
                {/* Category Tabs */}
                <div className="flex flex-wrap gap-2">
                  {query.data.groups.map((group) => {
                    const active = activeGroup?.category === group.category;
                    return (
                      <button
                        key={group.category}
                        type="button"
                        onClick={() => setSelectedCategory(group.category)}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                          active
                            ? 'bg-brand-purple text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {CATEGORY_META[group.category].label} ({group.quotes.length})
                      </button>
                    );
                  })}
                </div>

                {/* Savings Banner */}
                {activeGroup?.savings && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-green/40 bg-emerald-50/70 p-4 dark:border-emerald-700/50 dark:bg-emerald-950/30">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-green text-white">
                        <Sparkles className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                          Best Value in {CATEGORY_META[activeGroup.category].label}
                          {activeGroup.savings.isDemoBased ? ' (DEMO)' : ''}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          Save {formatInr(activeGroup.savings.savingsAmount)} (
                          {activeGroup.savings.savingsPercentage}%) with{' '}
                          {activeGroup.savings.cheapestProvider.toUpperCase()} vs{' '}
                          {activeGroup.savings.highestProvider.toUpperCase()}
                        </p>
                      </div>
                    </div>
                    <span className="text-xl font-extrabold text-brand-green">
                      {formatInr(activeGroup.savings.cheapestFare)}
                    </span>
                  </div>
                )}

                {/* Quote Cards */}
                {sortedQuotes.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {sortedQuotes.map((quote) => (
                      <ComparisonCard
                        key={quote.quoteId}
                        quote={quote}
                        searchId={query.data.searchId}
                        isCheapest={quote.quoteId === activeGroup?.cheapestQuoteId}
                        onBookNow={handleBookNow}
                        bookingBusy={bookingBusy}
                        capability={capabilityMap[quote.provider] ?? null}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No quotes available for this category"
                    description="Try selecting another ride category or refreshing providers."
                  />
                )}
              </div>

              <div className="space-y-5 lg:col-span-4">
                <RouteMapPreview
                  pickup={query.data.pickup}
                  destination={query.data.destination}
                  route={query.data.route}
                />

                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Provider Journey Transfer Capabilities
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Truthful deep-link support for pickup & destination handoff.
                  </p>
                  <ul className="mt-3 space-y-3 text-xs">
                    {query.data.providerStatuses.map((p) => {
                      const cap = capabilityMap[p.provider] ?? null;
                      const actions = getProviderUiActions(p.provider, cap);
                      const fullTransfer =
                        cap?.integrationStatus === 'FULL_JOURNEY_TRANSFER' ||
                        actions.supportsDirectTransfer;

                      return (
                        <li
                          key={p.provider}
                          className="space-y-2 border-b border-slate-100 pb-3 last:border-none last:pb-0 dark:border-slate-800"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <ProviderLogo provider={p.provider} size="sm" />
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                fullTransfer
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {fullTransfer && <CheckCircle2 className="h-3 w-3" />}
                              {cap?.integrationStatus ?? p.integrationStatus}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {fullTransfer
                                ? 'Pickup + destination prefilled automatically'
                                : 'Manual entry or partner API required'}
                            </span>
                            <button
                              type="button"
                              disabled={bookingBusy}
                              onClick={() => handleOpenAllVehicles(p.provider)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-brand-purple hover:bg-slate-50 dark:border-slate-700 dark:text-purple-300 dark:hover:bg-slate-800"
                            >
                              <Layers className="h-3 w-3" />
                              {fullTransfer ? 'View All Rides' : `Open ${p.displayName}`}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
