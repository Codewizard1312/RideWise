import type { ProviderId } from '@ridewise/shared-types';

interface ProviderLogoProps {
  provider: ProviderId;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

const PROVIDER_ASSETS: Record<
  ProviderId,
  {
    src: string;
    name: string;
    subtitle: string;
    alt: string;
    boxClass: string;
    imgClass: string;
    containerWidthClass: Record<'sm' | 'md' | 'lg', string>;
  }
> = {
  uber: {
    src: '/assets/providers/uber.svg',
    name: 'Uber',
    subtitle: 'Uber India',
    alt: 'Uber official logo',
    // Crisp high-contrast black pill in light mode (inverted white wordmark) & subtle light/dark framing
    boxClass: 'bg-white ring-1 ring-slate-200 shadow-sm dark:bg-white dark:ring-white/20',
    imgClass: 'h-full w-auto object-contain',
    containerWidthClass: {
      sm: 'h-8 px-2.5 rounded-xl',
      md: 'h-10 px-3 rounded-xl',
      lg: 'h-12 px-3.5 rounded-2xl',
    },
  },
  ola: {
    src: '/assets/providers/ola.svg',
    name: 'Ola',
    subtitle: 'Ola Cabs',
    alt: 'Ola official logo',
    boxClass: 'bg-white ring-1 ring-slate-200 shadow-sm dark:bg-white dark:ring-white/20',
    imgClass: 'h-full w-auto object-contain',
    containerWidthClass: {
      sm: 'h-8 px-2.5 rounded-xl',
      md: 'h-10 px-3 rounded-xl',
      lg: 'h-12 px-3.5 rounded-2xl',
    },
  },
  rapido: {
    src: '/assets/providers/rapido.svg',
    name: 'Rapido',
    subtitle: 'Rapido Mobility',
    alt: 'Rapido official logo',
    boxClass: 'bg-[#F8CB19]/15 ring-1 ring-[#F8CB19]/50 shadow-sm dark:bg-transparent dark:ring-transparent',
    imgClass: 'h-full w-auto object-contain',
    containerWidthClass: {
      sm: 'h-8 px-1 rounded-xl',
      md: 'h-10 px-1 rounded-xl',
      lg: 'h-12 px-1.5 rounded-2xl',
    },
  },
};

const IMG_HEIGHT_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-4',
  md: 'h-5',
  lg: 'h-6',
};

export function ProviderLogo({
  provider,
  size = 'md',
  showName = true,
}: ProviderLogoProps) {
  const asset = PROVIDER_ASSETS[provider];
  const frameSize = asset.containerWidthClass[size];
  const imgHeight = provider === 'rapido' ? (size === 'sm' ? 'h-7' : size === 'md' ? 'h-8' : 'h-10') : IMG_HEIGHT_CLASS[size];

  return (
    <div className="inline-flex items-center gap-2.5">
      <span
        className={`${frameSize} inline-flex shrink-0 items-center justify-center ${asset.boxClass}`}
      >
        <img
          src={asset.src}
          alt={asset.alt}
          className={`${imgHeight} w-auto max-w-none select-none object-contain`}
          loading="eager"
          decoding="async"
        />
      </span>

      {showName && (
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {asset.name}
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {asset.subtitle}
          </span>
        </div>
      )}
    </div>
  );
}
