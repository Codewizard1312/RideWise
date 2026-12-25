'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Activity, ShieldAlert, TrendingUp, Users } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ComparisonSkeleton, ErrorState } from '@/components/States';
import { ProviderLogo } from '@/components/ProviderLogo';
import { ridewiseApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const overviewQuery = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => ridewiseApi.getAdminOverview(),
    enabled: isAdmin,
  });

  const capabilitiesQuery = useQuery({
    queryKey: ['admin-provider-capabilities'],
    queryFn: () => ridewiseApi.getProviderCapabilities(),
    enabled: isAdmin,
  });

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-brand-navy dark:text-white">
          Admin Operations Dashboard
        </h1>

        {!isAdmin ? (
          <div className="mt-6 rounded-3xl border border-amber-300 bg-amber-50 p-8 text-center dark:border-amber-800 dark:bg-amber-950/30">
            <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
            <h2 className="mt-3 text-lg font-bold">Restricted Admin Area</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Only authenticated administrators can access platform telemetry and analytics.
            </p>
            <Link
              href="/home"
              className="mt-4 inline-block rounded-xl bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white"
            >
              Return Home
            </Link>
          </div>
        ) : overviewQuery.isLoading ? (
          <div className="mt-6">
            <ComparisonSkeleton />
          </div>
        ) : overviewQuery.isError ? (
          <div className="mt-6">
            <ErrorState message="Failed to fetch admin telemetry." />
          </div>
        ) : overviewQuery.data ? (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <Users className="h-5 w-5 text-brand-purpleLight" />
                <p className="mt-2 text-xs text-slate-500">Total Users</p>
                <p className="text-2xl font-extrabold">{overviewQuery.data.totalRegisteredUsers}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <TrendingUp className="h-5 w-5 text-brand-green" />
                <p className="mt-2 text-xs text-slate-500">Total Comparisons</p>
                <p className="text-2xl font-extrabold">{overviewQuery.data.totalRideComparisons}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <Activity className="h-5 w-5 text-brand-purpleLight" />
                <p className="mt-2 text-xs text-slate-500">Booking Redirects</p>
                <p className="text-2xl font-extrabold">{overviewQuery.data.totalBookingRedirects}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <Activity className="h-5 w-5 text-brand-green" />
                <p className="mt-2 text-xs text-slate-500">API Health</p>
                <p className="text-2xl font-extrabold uppercase">
                  {overviewQuery.data.apiHealth.status}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-sm font-bold">Quote Distribution (LIVE vs DEMO vs LINK)</h2>
                <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
                  {Object.entries(overviewQuery.data.quoteDistribution).map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                      <dt className="text-[11px] font-bold text-slate-500">{k}</dt>
                      <dd className="mt-1 text-xl font-extrabold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-sm font-bold">Popular Destinations</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {overviewQuery.data.popularDestinations.map((d) => (
                    <li key={d.destination} className="flex justify-between">
                      <span>{d.destination}</span>
                      <span className="font-bold">{d.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-bold">Provider Integration &amp; Journey Transfer Dashboard</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {(capabilitiesQuery.data?.providers ?? []).map((cap) => (
                  <div
                    key={cap.providerName}
                    className="rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                  >
                    <ProviderLogo provider={cap.providerName} size="sm" />
                    <p className="mt-2 font-mono text-[11px] font-bold text-brand-purple dark:text-purple-300">
                      {cap.integrationStatus}
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">
                      Pickup prefill: <strong>{cap.supportsPickupPrefill ? 'Yes' : 'No'}</strong> · Drop prefill:{' '}
                      <strong>{cap.supportsDestinationPrefill ? 'Yes' : 'No'}</strong>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-bold">Recent Activity</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <th className="py-2">Route</th>
                      <th className="py-2">Categories</th>
                      <th className="py-2">Type</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overviewQuery.data.recentActivity.map((act) => (
                      <tr key={act.searchId} className="border-b border-slate-100 dark:border-slate-800/60">
                        <td className="py-2 font-semibold">{act.route}</td>
                        <td className="py-2 uppercase">{act.categories.join(', ')}</td>
                        <td className="py-2">{act.isGuest ? 'Guest' : 'User'}</td>
                        <td className="py-2 text-slate-500">
                          {new Date(act.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </main>
      <Footer />
    </div>
  );
}
