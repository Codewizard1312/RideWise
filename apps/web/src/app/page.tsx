'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Hero3DShowcase } from '@/components/Hero3DShowcase';
import { Navbar } from '@/components/Navbar';
import { ProviderLogo } from '@/components/ProviderLogo';

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />

      <main className="flex-1">
        {/* Hero with 3D Interactive Showcase */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-purple-50/45 to-brand-surface py-16 dark:border-slate-800 dark:from-slate-950 dark:via-purple-950/25 dark:to-slate-950 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-purpleLight/30 bg-brand-purple/10 px-3.5 py-1 text-xs font-bold text-brand-purple dark:border-purple-500/40 dark:bg-purple-500/20 dark:text-purple-300">
                <MapPin className="h-3.5 w-3.5" />
                Live in Delhi NCR · India
              </span>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-brand-navy dark:text-white sm:text-5xl">
                Stop switching apps.{' '}
                <span className="bg-gradient-to-r from-brand-purple to-brand-purpleLight bg-clip-text text-transparent dark:from-purple-400 dark:to-emerald-400">
                  Compare every ride
                </span>{' '}
                in one tap.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                Enter your pickup and destination once or drop pins directly on
                the interactive Delhi NCR map. RideWise compares Uber, Ola, and
                Rapido across Bike, Auto, Mini, Sedan, and SUV.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5">
                <ProviderLogo provider="rapido" size="sm" />
                <ProviderLogo provider="ola" size="sm" />
                <ProviderLogo provider="uber" size="sm" />
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/home"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-purple px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-purple/25 transition hover:-translate-y-0.5 hover:bg-brand-purpleLight"
                >
                  Compare Fares Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Create Free Account
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-green" />
                  Interactive Map Pinning
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand-green" />
                  Official provider links only
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-brand-green" />
                  PWA + Android ready
                </span>
              </div>
            </motion.div>

            <Hero3DShowcase />
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-brand-navy dark:text-white sm:text-3xl">
              How RideWise saves on every Delhi NCR trip
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Transparent comparison without hidden markups or scraped prices.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Pin on Interactive Map',
                desc: 'Use GPS detection, autocomplete, or click & drag pickup/drop pins directly on the Delhi NCR map.',
              },
              {
                step: '02',
                title: 'Compare Apples-to-Apples',
                desc: 'Bike, Auto, Mini, Sedan, and SUV quotes are strictly grouped within matching categories.',
              },
              {
                step: '03',
                title: 'Book in Official App',
                desc: 'Jump directly to Uber, Ola, or Rapido with verified deep links and web fallbacks.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="text-xs font-extrabold tracking-widest text-brand-purpleLight">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
