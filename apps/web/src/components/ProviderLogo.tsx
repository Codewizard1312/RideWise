import type { ProviderId } from '@ridewise/shared-types';

interface ProviderLogoProps {
  provider: ProviderId;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 rounded-xl',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
};

export function ProviderLogo({
  provider,
  size = 'md',
  showName = true,
}: ProviderLogoProps) {
  const dim = SIZE_CLASSES[size];

  return (
    <div className="inline-flex items-center gap-2.5">
      {provider === 'uber' && (
        <span
          aria-hidden="true"
          className={`${dim} relative inline-flex shrink-0 items-center justify-center bg-neutral-950 text-white shadow-md ring-1 ring-white/15`}
        >
          <svg viewBox="0 0 40 40" className="h-6 w-6">
            <rect
              x="3"
              y="3"
              width="34"
              height="34"
              rx="8"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1.5"
            />
            <text
              x="20"
              y="24"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="800"
              fontFamily="Inter, system-ui, sans-serif"
              letterSpacing="-0.4"
            >
              Uber
            </text>
          </svg>
        </span>
      )}

      {provider === 'ola' && (
        <span
          aria-hidden="true"
          className={`${dim} relative inline-flex shrink-0 items-center justify-center bg-slate-900 shadow-md ring-1 ring-lime-400/30`}
        >
          <svg viewBox="0 0 40 40" className="h-7 w-7">
            <circle cx="20" cy="20" r="12" fill="#A3E635" />
            <circle cx="20" cy="20" r="6" fill="#0F172A" />
            <circle cx="20" cy="20" r="2.2" fill="#A3E635" />
          </svg>
        </span>
      )}

      {provider === 'rapido' && (
        <span
          aria-hidden="true"
          className={`${dim} relative inline-flex shrink-0 items-center justify-center bg-amber-400 text-neutral-950 shadow-md ring-1 ring-amber-500/40`}
        >
          <svg viewBox="0 0 40 40" className="h-7 w-7">
            <path
              d="M9 24c2.5-6.5 8-10.5 14.5-10.5 3.6 0 6.5 1.8 7.5 4.8l-5.2 1.2c-.6-1.3-1.8-2-3.4-2-3.4 0-6.1 2.2-7.3 5.5H27l-1.3 3.5H8.5L9 24Z"
              fill="#111827"
            />
            <circle cx="14.5" cy="28" r="2.5" fill="#111827" />
            <circle cx="25.5" cy="28" r="2.5" fill="#111827" />
          </svg>
        </span>
      )}

      {showName && (
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {provider === 'uber'
              ? 'Uber'
              : provider === 'ola'
                ? 'Ola'
                : 'Rapido'}
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {provider === 'uber'
              ? 'Uber India'
              : provider === 'ola'
                ? 'Ola Cabs'
                : 'Rapido Mobility'}
          </span>
        </div>
      )}
    </div>
  );
}
