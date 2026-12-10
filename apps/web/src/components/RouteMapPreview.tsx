'use client';

import { Clock, MapPin, Navigation2, Route } from 'lucide-react';
import { useState } from 'react';
import type { LocationPoint, RouteSummary } from '@ridewise/shared-types';
import { InteractiveDelhiMap } from '@/components/InteractiveDelhiMap';

export function RouteMapPreview({
  pickup,
  destination,
  route,
  onSelectPickup,
  onSelectDestination,
  allowInteractivePinning = false,
}: {
  pickup: LocationPoint | null;
  destination: LocationPoint | null;
  route?: RouteSummary | null;
  onSelectPickup?: (point: LocationPoint) => void;
  onSelectDestination?: (point: LocationPoint) => void;
  allowInteractivePinning?: boolean;
}) {
  const [activeTarget, setActiveTarget] = useState<'pickup' | 'destination'>('pickup');

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
          <Navigation2 className="h-3.5 w-3.5 text-brand-purpleLight" />
          Interactive Delhi NCR Map
        </span>
        {allowInteractivePinning && (
          <span className="text-[11px] font-medium text-slate-500">
            Click map or drag pins
          </span>
        )}
      </div>

      <InteractiveDelhiMap
        pickup={pickup}
        destination={destination}
        onSelectPickup={onSelectPickup}
        onSelectDestination={onSelectDestination}
        activeTarget={allowInteractivePinning ? activeTarget : null}
        onChangeActiveTarget={setActiveTarget}
        showModeControls={allowInteractivePinning}
        heightClass="h-64"
      />

      <div className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/50">
        <div className="flex items-center gap-2 pr-3">
          <Route className="h-4 w-4 text-brand-purpleLight" />
          <div>
            <p className="text-slate-500 dark:text-slate-400">Est. Distance</p>
            <p className="font-semibold text-slate-900 dark:text-white">
              {route ? `${route.distanceKm} km` : 'Calculated on compare'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 pl-3">
          <Clock className="h-4 w-4 text-brand-green" />
          <div>
            <p className="text-slate-500 dark:text-slate-400">Est. Travel Time</p>
            <p className="font-semibold text-slate-900 dark:text-white">
              {route ? `${route.durationMinutes} min` : 'Traffic-aware ETA'}
            </p>
          </div>
        </div>
      </div>

      {(pickup || destination) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 text-brand-purpleLight" />
            {pickup?.label ?? 'Select pickup'} → {destination?.label ?? 'Select drop'}
          </span>
          {route && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium dark:bg-slate-800">
              {route.source === 'GOOGLE_ROUTES' ? 'Google Routes' : 'NCR Estimate'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
