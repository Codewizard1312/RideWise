'use client';

import { Bike, Car, CarFront, Truck } from 'lucide-react';
import { RIDE_CATEGORIES, type RideCategory } from '@ridewise/shared-types';
import { CATEGORY_META } from '@/lib/constants';

const ICONS: Record<RideCategory, React.ComponentType<{ className?: string }>> = {
  bike: Bike,
  auto: CarFront,
  mini: Car,
  sedan: Car,
  suv: Truck,
};

export function CategorySelector({
  selected,
  onToggle,
}: {
  selected: RideCategory[];
  onToggle: (cat: RideCategory) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
      {RIDE_CATEGORIES.map((category) => {
        const active = selected.includes(category);
        const meta = CATEGORY_META[category];
        const Icon = ICONS[category];
        return (
          <button
            key={category}
            type="button"
            onClick={() => onToggle(category)}
            aria-pressed={active}
            className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
              active
                ? 'border-brand-purpleLight bg-brand-purple/5 text-brand-purple shadow-sm dark:border-purple-400 dark:bg-purple-500/15 dark:text-purple-200'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <Icon className="h-4 w-4" />
              <span className="text-[10px] font-medium opacity-75">{meta.seats}</span>
            </div>
            <span className="mt-2 text-sm font-semibold">{meta.label}</span>
            <span className="text-[11px] opacity-75">{meta.subtitle}</span>
          </button>
        );
      })}
    </div>
  );
}
