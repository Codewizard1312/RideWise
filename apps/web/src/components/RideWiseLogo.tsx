import { Navigation } from 'lucide-react';

export function RideWiseLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-purpleLight text-white shadow-sm">
        <Navigation className="h-5 w-5" />
      </span>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-bold tracking-tight text-brand-navy dark:text-white">
            Ride<span className="text-brand-purpleLight dark:text-purple-400">Wise</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Compare · Choose · Save
          </span>
        </div>
      )}
    </div>
  );
}
