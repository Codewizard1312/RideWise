'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, History } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ComparisonSkeleton, EmptyState } from '@/components/States';
import { ridewiseApi } from '@/lib/api';
import { formatInr } from '@/lib/constants';
import { useAuthStore } from '@/store/auth-store';
import { useSearchStore } from '@/store/search-store';

export default function SearchHistoryPage() {
  const user = useAuthStore((s) => s.user);
  const localRecent = useSearchStore((s) => s.recentSearches);

  const historyQuery = useQuery({
    queryKey: ['ride-history'],
    queryFn: () => ridewiseApi.getRideHistory(),
    enabled: Boolean(user),
  });

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-navy dark:text-white">
              Search History
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {user
                ? 'Synced comparisons for your RideWise account.'
                : 'Showing recent guest searches saved on this device.'}
            </p>
          </div>
          <Link
            href="/home"
            className="rounded-xl bg-brand-purple px-4 py-2 text-xs font-bold text-white"
          >
            New Search
          </Link>
        </div>

        <div className="mt-6 space-y-3">
          {user && historyQuery.isLoading && <ComparisonSkeleton />}

          {user && historyQuery.data?.items.length ? (
            historyQuery.data.items.map((item) => (
              <Link
                key={item.searchId}
                href={`/compare/${encodeURIComponent(item.searchId)}`}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-purpleLight dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.pickup.label} → {item.destination.label}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.categories.join(' · ').toUpperCase()} ·{' '}
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  {item.cheapestFare !== null && (
                    <p className="text-base font-extrabold text-brand-green">
                      From {formatInr(item.cheapestFare)}
                    </p>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purpleLight">
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))
          ) : !user && localRecent.length ? (
            localRecent.map((item) => (
              <Link
                key={item.searchId}
                href={`/compare/${encodeURIComponent(item.searchId)}`}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-3">
                  <History className="h-5 w-5 text-brand-purpleLight" />
                  <div>
                    <p className="text-sm font-bold">
                      {item.pickup.label} → {item.destination.label}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))
          ) : (
            <EmptyState
              title="No search history yet"
              description="Compare ride fares between any two Delhi NCR points to record history."
              action={
                <Link
                  href="/home"
                  className="rounded-xl bg-brand-purple px-4 py-2 text-sm font-semibold text-white"
                >
                  Compare Now
                </Link>
              }
            />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
