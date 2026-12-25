'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Info,
  Layers,
  Sparkles,
} from 'lucide-react';
import type {
  BookingMode,
  FareQuote,
  ProviderCapability,
} from '@ridewise/shared-types';
import { ProviderLogo } from '@/components/ProviderLogo';
import { getProviderUiActions } from '@/lib/booking-handoff';
import { formatInr } from '@/lib/constants';

export function ComparisonCard({
  quote,
  searchId,
  isCheapest,
  onBookNow,
  bookingBusy = false,
  capability = null,
}: {
  quote: FareQuote;
  searchId: string;
  isCheapest: boolean;
  onBookNow: (quote: FareQuote, bookingMode?: BookingMode) => void;
  bookingBusy?: boolean;
  capability?: ProviderCapability | null;
}) {
  const isLinkOnly = quote.quoteSource === 'LINK_ONLY';
  const actions = getProviderUiActions(quote.provider, capability);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className={`group relative flex flex-col justify-between rounded-2xl border p-5 transition-shadow ${
        isCheapest
          ? 'border-brand-green/80 bg-gradient-to-b from-emerald-50/80 via-white to-white shadow-[0_16px_36px_-12px_rgba(16,185,129,0.28)] ring-1 ring-brand-green/40 dark:border-emerald-500/70 dark:from-emerald-950/35 dark:via-slate-900 dark:to-slate-900'
          : 'border-slate-200/90 bg-white shadow-[0_12px_28px_-14px_rgba(15,23,42,0.18)] hover:shadow-[0_20px_38px_-14px_rgba(76,29,149,0.22)] dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ProviderLogo provider={quote.provider} size="md" showName={false} />

          <div className="flex flex-wrap items-center gap-1.5">
            {isCheapest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-green px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                <Sparkles className="h-3 w-3" />
                CHEAPEST
              </span>
            )}
            {quote.isDemo && (
              <span className="rounded-full border border-amber-400/50 bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                DEMO
              </span>
            )}
            {!quote.isDemo && quote.quoteSource === 'LIVE_API' && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                LIVE
              </span>
            )}
            {isLinkOnly && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                LINK ONLY
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {quote.providerRideType}
          </h3>
          {actions.supportsDirectTransfer ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Auto Prefill
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              Manual Route Entry
            </span>
          )}
        </div>

        <div className="mt-1.5">
          {isLinkOnly ? (
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Check live fare in {quote.providerDisplayName} app
            </p>
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-brand-navy dark:text-white">
                {formatInr(quote.estimatedFareMin)}
              </span>
              {quote.estimatedFareMax > quote.estimatedFareMin && (
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  – {formatInr(quote.estimatedFareMax)}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {quote.etaMinutes !== null ? `ETA ${quote.etaMinutes} min` : 'ETA in app'}
          </span>
          {quote.estimatedDurationMinutes !== null && (
            <span>· Trip ~{quote.estimatedDurationMinutes} min</span>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={bookingBusy}
            onClick={() => onBookNow(quote, 'selected_vehicle')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-60 ${
              isCheapest
                ? 'bg-brand-green hover:bg-emerald-600'
                : 'bg-brand-purple hover:bg-brand-purpleLight'
            }`}
          >
            {actions.primaryLabel}
            <ArrowUpRight className="h-4 w-4" />
          </button>

          <Link
            href={`/rides/${encodeURIComponent(searchId)}/${encodeURIComponent(quote.quoteId)}`}
            aria-label={`View details for ${quote.providerRideType}`}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Info className="h-4 w-4" />
          </Link>
        </div>

        {actions.secondaryLabel && (
          <button
            type="button"
            disabled={bookingBusy}
            onClick={() => onBookNow(quote, 'view_all')}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Layers className="h-3.5 w-3.5 text-brand-purpleLight" />
            {actions.secondaryLabel} in {quote.providerDisplayName}
          </button>
        )}
      </div>
    </motion.div>
  );
}
