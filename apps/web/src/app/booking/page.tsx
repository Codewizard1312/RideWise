'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Check, Copy, ExternalLink, Info, ShieldCheck, Smartphone, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ProviderLogo } from '@/components/ProviderLogo';
import { EmptyState } from '@/components/States';
import { formatJourneyDetailsText, launchProviderFromWeb } from '@/lib/booking-handoff';
import { CATEGORY_META } from '@/lib/constants';
import { useSearchStore } from '@/store/search-store';

export default function BookingRedirectPage() {
  const redirect = useSearchStore((s) => s.lastRedirect);
  const activeJourney = useSearchStore((s) => s.activeJourney);
  const [copied, setCopied] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const handleCopyJourney = async () => {
    if (!activeJourney && !redirect) return;
    const text = activeJourney
      ? formatJourneyDetailsText(activeJourney)
      : `Provider: ${redirect?.providerDisplayName}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handlePrimaryLaunch = () => {
    if (!redirect) return;
    const result = launchProviderFromWeb(redirect);
    setPopupBlocked(result.popupBlocked);
  };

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
          <div className="space-y-5">
            {redirect.journeyId && (
              <Link
                href={`/compare/${encodeURIComponent(redirect.journeyId)}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-purple dark:text-slate-300"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to fare comparison
              </Link>
            )}

            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <ProviderLogo provider={redirect.provider} size="lg" showName={false} />
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple/10 px-3 py-1 text-xs font-bold text-brand-purple dark:bg-purple-500/20 dark:text-purple-300">
                      <ShieldCheck className="h-4 w-4" />
                      {redirect.integrationStatus.replace(/_/g, ' ')}
                    </span>
                    <h1 className="mt-2 text-2xl font-extrabold text-brand-navy dark:text-white">
                      Continue in {redirect.providerDisplayName}
                    </h1>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                {redirect.userMessage}
              </p>

              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {redirect.disclaimer}
              </p>

              {!redirect.quoteFresh && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Selected quote expired before handoff. Please verify live pricing inside{' '}
                    {redirect.providerDisplayName}.
                  </span>
                </div>
              )}

              {activeJourney && (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wider text-slate-500">
                      Active Journey Context
                    </span>
                    {activeJourney.selectedVehicleCategory && (
                      <span className="rounded-md bg-brand-purple/10 px-2 py-0.5 font-semibold text-brand-purple dark:text-purple-300">
                        {CATEGORY_META[activeJourney.selectedVehicleCategory].label} ·{' '}
                        {redirect.bookingMode === 'view_all' ? 'View All Vehicles' : 'Selected Vehicle'}
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-slate-700 dark:text-slate-300">
                    <p>
                      <strong>Pickup:</strong> {activeJourney.pickupName} ({activeJourney.pickupFullAddress})
                    </p>
                    <p>
                      <strong>Drop:</strong> {activeJourney.destinationName} ({activeJourney.destinationFullAddress})
                    </p>
                    <p className="text-slate-500">
                      RideWise route estimate: {activeJourney.distanceKm.toFixed(1)} km · ~
                      {Math.round(activeJourney.durationMinutes)} min (final route/fare calculated by{' '}
                      {redirect.providerDisplayName})
                    </p>
                  </div>
                </div>
              )}

              {popupBlocked && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  Your browser blocked automatic popup opening. Click the direct link button below to launch{' '}
                  {redirect.providerDisplayName}.
                </div>
              )}

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={handlePrimaryLaunch}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-purple px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-brand-purpleLight"
                >
                  {redirect.pickupTransferSupported && redirect.destinationTransferSupported
                    ? redirect.bookingMode === 'view_all'
                      ? `View All Rides in ${redirect.providerDisplayName}`
                      : `Continue to ${redirect.providerDisplayName} (Prefilled)`
                    : `Open ${redirect.providerDisplayName}`}
                  <ArrowUpRight className="h-4 w-4" />
                </button>

                <a
                  href={redirect.fallbackUrl || redirect.links.webBookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800"
                >
                  Open {redirect.providerDisplayName} Official Website
                  <ExternalLink className="h-4 w-4" />
                </a>

                {redirect.links.appDeepLink && (
                  <a
                    href={redirect.links.appDeepLink}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800"
                  >
                    <Smartphone className="h-4 w-4" />
                    Launch {redirect.providerDisplayName} Mobile App Link
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleCopyJourney}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/30 dark:text-emerald-200 dark:hover:bg-emerald-950/50"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Journey Details Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Journey Details (Pickup & Drop Addresses)
                    </>
                  )}
                </button>
              </div>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-50 p-4 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-400">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-purpleLight" />
                <div className="space-y-1">
                  <p>
                    Pickup transfer:{' '}
                    <strong>{redirect.pickupTransferSupported ? 'Supported & passed' : 'Manual / Partner API required'}</strong>
                    {' · '}Destination transfer:{' '}
                    <strong>{redirect.destinationTransferSupported ? 'Supported & passed' : 'Manual / Partner API required'}</strong>
                  </p>
                  {redirect.transferredFields.length > 0 && (
                    <p>Transferred parameters: {redirect.transferredFields.join(', ')}</p>
                  )}
                  {redirect.missingFields.length > 0 && (
                    <p>Not auto-transferred: {redirect.missingFields.join('; ')}</p>
                  )}
                  <p>
                    Opening an external provider app or website does not confirm a ride booking.
                  </p>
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
