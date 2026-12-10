'use client';

import { Check, MapPin, X } from 'lucide-react';
import { useState } from 'react';
import type { LocationPoint } from '@ridewise/shared-types';
import { InteractiveDelhiMap } from '@/components/InteractiveDelhiMap';

interface MapPickerModalProps {
  open: boolean;
  target: 'pickup' | 'destination';
  initialPoint: LocationPoint | null;
  otherPoint?: LocationPoint | null;
  onConfirm: (point: LocationPoint) => void;
  onClose: () => void;
}

export function MapPickerModal({
  open,
  target,
  initialPoint,
  otherPoint = null,
  onConfirm,
  onClose,
}: MapPickerModalProps) {
  const [draft, setDraft] = useState<LocationPoint | null>(
    initialPoint ?? {
      label: 'Connaught Place',
      address: 'Connaught Place, New Delhi, Delhi 110001',
      coordinates: { latitude: 28.6139, longitude: 77.209 },
      city: 'Delhi NCR',
    },
  );

  if (!open) return null;

  const pickup = target === 'pickup' ? draft : otherPoint;
  const destination = target === 'destination' ? draft : otherPoint;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Select ${target} on map`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Select {target === 'pickup' ? 'Pickup' : 'Destination'} on Map
            </h2>
            <p className="text-xs text-slate-500">
              Click anywhere on the Delhi NCR map or drag the pin to adjust.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map picker"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <InteractiveDelhiMap
          pickup={pickup}
          destination={destination}
          activeTarget={target}
          onSelectPickup={target === 'pickup' ? setDraft : undefined}
          onSelectDestination={target === 'destination' ? setDraft : undefined}
          heightClass="h-80"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <MapPin className="h-4 w-4 shrink-0 text-brand-purpleLight" />
              <span className="truncate">{draft?.label ?? 'Tap map to pin'}</span>
            </p>
            <p className="truncate text-xs text-slate-500">
              {draft?.address}
            </p>
          </div>

          <button
            type="button"
            disabled={!draft}
            onClick={() => {
              if (draft) onConfirm(draft);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-purple px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-purpleLight disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            Confirm {target === 'pickup' ? 'Pickup' : 'Drop'}
          </button>
        </div>
      </div>
    </div>
  );
}
