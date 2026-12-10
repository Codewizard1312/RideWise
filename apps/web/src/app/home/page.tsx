'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownUp, ArrowRight, Bookmark, History, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { CategorySelector } from '@/components/CategorySelector';
import { Footer } from '@/components/Footer';
import { LocationInput } from '@/components/LocationInput';
import { Navbar } from '@/components/Navbar';
import { RideWiseLogo } from '@/components/RideWiseLogo';
import { RouteMapPreview } from '@/components/RouteMapPreview';
import { ridewiseApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { useSearchStore } from '@/store/search-store';

export default function HomePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const {
    pickup,
    destination,
    selectedCategories,
    includeDemoQuotes,
    recentSearches,
    setPickup,
    setDestination,
    swapLocations,
    toggleCategory,
    setLastComparison,
  } = useSearchStore();

  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const favouritesQuery = useQuery({
    queryKey: ['favourites'],
    queryFn: () => ridewiseApi.getFavouriteLocations(),
    enabled: Boolean(user),
  });

  const handleCompare = async () => {
    if (!pickup || !destination) {
      setError('Please select both a pickup and a destination.');
      return;
    }
    setError(null);
    setComparing(true);
    try {
      const comparison = await ridewiseApi.compareRides({
        pickup,
        destination,
        categories: selectedCategories,
        includeDemoQuotes,
      });
      setLastComparison(comparison);
      router.push(`/compare/${encodeURIComponent(comparison.searchId)}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to compare ride fares right now.',
      );
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <RideWiseLogo />
          <span className="rounded-full bg-brand-purple/10 px-3.5 py-1 text-xs font-semibold text-brand-purple dark:bg-purple-500/20 dark:text-purple-300">
            Delhi NCR · Uber · Ola · Rapido
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Location & Category Form */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-4">
                <LocationInput
                  label="Pickup Location"
                  placeholder="Enter Delhi NCR pickup point"
                  value={pickup}
                  otherPoint={destination}
                  onChange={setPickup}
                  showCurrentLocation
                  accentColor="purple"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={swapLocations}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <ArrowDownUp className="h-3.5 w-3.5" />
                    Swap locations
                  </button>
                </div>

                <LocationInput
                  label="Destination"
                  placeholder="Where are you heading?"
                  value={destination}
                  otherPoint={pickup}
                  onChange={setDestination}
                  accentColor="green"
                />
              </div>

              <div className="mt-6">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Ride Categories
                </p>
                <CategorySelector
                  selected={selectedCategories}
                  onToggle={toggleCategory}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={comparing}
                onClick={handleCompare}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-purple px-6 py-4 text-base font-bold text-white shadow-md transition hover:bg-brand-purpleLight disabled:opacity-60"
              >
                {comparing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Comparing Fares...
                  </>
                ) : (
                  <>
                    Compare Fares
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>
            </section>

            {/* Saved Locations */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <Bookmark className="h-4 w-4 text-brand-purpleLight" />
                  Saved Locations
                </h2>
                <Link
                  href="/favourites"
                  className="text-xs font-semibold text-brand-purple hover:underline dark:text-purple-400"
                >
                  Manage
                </Link>
              </div>

              {user ? (
                favouritesQuery.data?.items.length ? (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {favouritesQuery.data.items.map((fav) => (
                      <div
                        key={fav.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {fav.label}
                          </p>
                          <p className="truncate text-slate-500">
                            {fav.location.address}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => setPickup(fav.location)}
                            className="rounded-lg bg-slate-100 px-2 py-1 font-semibold hover:bg-slate-200 dark:bg-slate-800"
                          >
                            Pickup
                          </button>
                          <button
                            type="button"
                            onClick={() => setDestination(fav.location)}
                            className="rounded-lg bg-brand-purple/10 px-2 py-1 font-semibold text-brand-purple hover:bg-brand-purple/20 dark:text-purple-300"
                          >
                            Drop
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    No saved places yet. Add Home or Work in{' '}
                    <Link href="/favourites" className="font-semibold underline">
                      Favourite Locations
                    </Link>
                    .
                  </p>
                )
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  <Link href="/login" className="font-semibold text-brand-purple underline">
                    Sign in
                  </Link>{' '}
                  to access your saved Home & Work pins across web and Android.
                </p>
              )}
            </section>
          </div>

          {/* Right: Map Preview & Recent Searches */}
          <div className="space-y-6 lg:col-span-5">
            <RouteMapPreview
              pickup={pickup}
              destination={destination}
              onSelectPickup={setPickup}
              onSelectDestination={setDestination}
              allowInteractivePinning
            />

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <History className="h-4 w-4 text-brand-green" />
                  Recent Searches
                </h2>
                <Link
                  href="/history"
                  className="text-xs font-semibold text-brand-purple hover:underline dark:text-purple-400"
                >
                  View all
                </Link>
              </div>

              {recentSearches.length > 0 ? (
                <ul className="mt-4 space-y-2.5">
                  {recentSearches.slice(0, 4).map((item) => (
                    <li key={item.searchId}>
                      <button
                        type="button"
                        onClick={() => {
                          setPickup(item.pickup);
                          setDestination(item.destination);
                        }}
                        className="w-full rounded-xl border border-slate-200 p-3 text-left transition hover:border-brand-purpleLight dark:border-slate-800"
                      >
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.pickup.label} → {item.destination.label}
                        </p>
                        <p className="mt-0.5 text-[11px] uppercase text-slate-500">
                          {item.categories.join(' · ')}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Your recent Delhi NCR comparisons will appear here.
                </p>
              )}
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
