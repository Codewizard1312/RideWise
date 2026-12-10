'use client';

import Link from 'next/link';
import { ExternalLink, Info, ShieldCheck, Smartphone } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ProviderLogo } from '@/components/ProviderLogo';
import { EmptyState } from '@/components/States';
import { useSearchStore } from '@/store/search-store';

export default function BookingRedirectPage() {
  const redirect = useSearchStore((s) => s.lastRedirect);

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        {!redirect ? (
          <EmptyState
            title="No active provider redirect"
            description="Select a ride from comparison results to open the provider's official booking page."
            action={
              <Link
                href="/home"
                className="rounded-xl bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white"
              >
                Compare Rides
              </Link>
            }
          />
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-4">
              <ProviderLogo provider={redirect.provider} size="lg" showName={false} />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple/10 px-3 py-1 text-xs font-bold text-brand-purple dark:bg-purple-500/20 dark:text-purple-300">
                  <ShieldCheck className="h-4 w-4" />
                  Official Provider Hand-off
                </span>
                <h1 className="mt-2 text-2xl font-extrabold text-brand-navy dark:text-white">
                  Continue in {redirect.providerDisplayName}
                </h1>
              </div>
            </div>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {redirect.disclaimer}
            </p>

            {!redirect.quoteFresh && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                Note: The selected quote had expired before redirection. Please verify live pricing inside {redirect.providerDisplayName}.
              </div>
            )}

            <div className="mt-6 space-y-3">
              <a
                href={redirect.links.webBookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-purple px-5 py-3.5 text-sm font-bold text-white hover:bg-brand-purpleLight"
              >
                Open {redirect.providerDisplayName} Web Booking
                <ExternalLink className="h-4 w-4" />
              </a>

              {redirect.links.appDeepLink && (
                <a
                  href={redirect.links.appDeepLink}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <Smartphone className="h-4 w-4" />
                  Launch {redirect.providerDisplayName} App
                </a>
              )}
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-50 p-4 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-400">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-purpleLight" />
              <div>
                <p>
                  Route pre-fill:{' '}
                  <strong>
                    {redirect.passesPickupAndDestination
                      ? 'Pickup & destination passed in link'
                      : 'Re-enter or confirm pickup/drop in provider app'}
                  </strong>
                </p>
                <p className="mt-1">
                  Opening an external provider app does not confirm a ride booking.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
