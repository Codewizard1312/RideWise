import type { ProviderId, RideCategory } from '@ridewise/shared-types';

export const CATEGORY_META: Record<
  RideCategory,
  { label: string; subtitle: string; seats: string }
> = {
  bike: { label: 'Bike', subtitle: 'Fastest solo commute', seats: '1 seat' },
  auto: { label: 'Auto', subtitle: 'Everyday NCR short hops', seats: '3 seats' },
  mini: { label: 'Mini', subtitle: 'AC hatchback cabs', seats: '4 seats' },
  sedan: { label: 'Sedan', subtitle: 'Spacious comfort rides', seats: '4 seats' },
  suv: { label: 'SUV', subtitle: 'Group & airport luggage', seats: '6 seats' },
};

export const PROVIDER_BADGE_STYLES: Record<
  ProviderId,
  { name: string; pill: string }
> = {
  uber: {
    name: 'Uber',
    pill: 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900',
  },
  ola: {
    name: 'Ola',
    pill: 'bg-lime-500/15 text-lime-800 border border-lime-500/30 dark:text-lime-300',
  },
  rapido: {
    name: 'Rapido',
    pill: 'bg-amber-400/20 text-amber-900 border border-amber-400/40 dark:text-amber-300',
  },
};

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
