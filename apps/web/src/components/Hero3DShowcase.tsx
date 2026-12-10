'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { MapPin, Sparkles, TrendingDown } from 'lucide-react';
import { ProviderLogo } from '@/components/ProviderLogo';

const SAMPLE_ROWS = [
  {
    provider: 'rapido' as const,
    ride: 'Rapido Bike',
    eta: '3 min away',
    fare: '₹48',
    cheapest: true,
  },
  {
    provider: 'ola' as const,
    ride: 'Ola Bike',
    eta: '5 min away',
    fare: '₹58',
    cheapest: false,
  },
  {
    provider: 'uber' as const,
    ride: 'Uber Moto',
    eta: '4 min away',
    fare: '₹65',
    cheapest: false,
  },
];

export function Hero3DShowcase() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto w-full max-w-lg py-6"
      style={{ perspective: '1200px' }}
    >
      {/* Ambient 3D Glows */}
      <div className="pointer-events-none absolute -left-8 top-4 h-56 w-56 rounded-full bg-brand-purpleLight/25 blur-3xl dark:bg-purple-600/30" />
      <div className="pointer-events-none absolute -right-6 bottom-2 h-56 w-56 rounded-full bg-brand-green/25 blur-3xl dark:bg-emerald-500/25" />

      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative rounded-[28px] border border-white/60 bg-white/85 p-6 shadow-[0_28px_70px_-15px_rgba(76,29,149,0.28)] backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/85 dark:shadow-[0_28px_70px_-15px_rgba(0,0,0,0.65)]"
      >
        {/* Floating 3D Savings Badge */}
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transform: 'translateZ(42px)' }}
          className="absolute -right-4 -top-5 z-20 flex items-center gap-2 rounded-2xl border border-emerald-400/50 bg-gradient-to-r from-emerald-500 to-brand-green px-4 py-2.5 text-white shadow-xl"
        >
          <TrendingDown className="h-4 w-4" />
          <span className="text-xs font-extrabold tracking-wide">
            Save ₹17 (26.15%)
          </span>
        </motion.div>

        {/* Header */}
        <div
          style={{ transform: 'translateZ(20px)' }}
          className="flex items-center justify-between border-b border-slate-200/70 pb-4 dark:border-slate-800"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple/10 text-brand-purpleLight dark:bg-purple-500/20">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Sample Delhi NCR Route
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Rajiv Chowk → Mandi House (Bike)
              </p>
            </div>
          </div>
          <span className="rounded-full border border-amber-400/50 bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
            DEMO
          </span>
        </div>

        {/* Mini 3D Isometric Route Ribbon */}
        <div
          style={{ transform: 'translateZ(16px)' }}
          className="mt-4 flex items-center justify-between rounded-2xl bg-gradient-to-r from-slate-900 via-brand-purple to-slate-900 px-4 py-3 text-xs text-white shadow-inner"
        >
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-300 ring-4 ring-purple-400/30" />
            <span className="font-semibold">Rajiv Chowk</span>
          </div>
          <div className="mx-3 flex-1 border-t-2 border-dashed border-emerald-400/70" />
          <div className="flex items-center gap-2">
            <span className="font-semibold">Mandi House</span>
            <span className="h-2.5 w-2.5 rounded-full bg-brand-green ring-4 ring-emerald-400/30" />
          </div>
        </div>

        {/* Provider Rows with Real App Logos */}
        <div
          style={{ transform: 'translateZ(28px)' }}
          className="mt-4 space-y-3"
        >
          {SAMPLE_ROWS.map((row) => (
            <div
              key={row.provider}
              className={`flex items-center justify-between rounded-2xl border p-3.5 transition ${
                row.cheapest
                  ? 'border-brand-green/80 bg-gradient-to-r from-emerald-50/90 to-white shadow-md dark:border-emerald-500/70 dark:from-emerald-950/40 dark:to-slate-900'
                  : 'border-slate-200/80 bg-white/80 dark:border-slate-800 dark:bg-slate-950/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <ProviderLogo provider={row.provider} size="md" showName={false} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {row.ride}
                    </span>
                    {row.cheapest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-green px-2 py-0.5 text-[10px] font-bold text-white">
                        <Sparkles className="h-2.5 w-2.5" />
                        CHEAPEST
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {row.eta}
                  </p>
                </div>
              </div>
              <span className="text-xl font-extrabold text-brand-navy dark:text-white">
                {row.fare}
              </span>
            </div>
          ))}
        </div>

        {/* Bottom Floating 3D Pill */}
        <div
          style={{ transform: 'translateZ(18px)' }}
          className="mt-4 flex items-center justify-between rounded-xl bg-slate-100/90 px-4 py-2.5 text-xs font-medium text-slate-600 dark:bg-slate-800/80 dark:text-slate-300"
        >
          <span>Move pointer to tilt 3D preview</span>
          <span className="font-bold text-emerald-700 dark:text-emerald-400">
            Save ₹17 (26.15%)
          </span>
        </div>
      </motion.div>
    </div>
  );
}
