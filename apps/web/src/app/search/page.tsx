'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, Compass, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { LocationPoint } from '@ridewise/shared-types';
import { CategorySelector } from '@/components/CategorySelector';
import { Footer } from '@/components/Footer';
import { LocationInput } from '@/components/LocationInput';
import { Navbar } from '@/components/Navbar';
import { RouteMapPreview } from '@/components/RouteMapPreview';
import { ridewiseApi } from '@/lib/api';
import { useSearchStore } from '@/store/search-store';

const NCR_CORRIDORS: Array<{
  title: string;
  pickup: LocationPoint;
  destination: LocationPoint;
}> = [
  {
    title: 'Connaught Place → DLF CyberHub',
    pickup: {
      label: 'Connaught Place',
      address: 'Connaught Place, New Delhi, Delhi 110001',
      coordinates: { latitude: 28.6315, longitude: 77.2167 },
      city: 'Delhi NCR',
    },
    destination: {
      label: 'DLF CyberHub',
      address: 'DLF Cyber City, Phase 2, Gurugram, Haryana 122002',
      coordinates: { latitude: 28.495, longitude: 77.0895 },
      city: 'Delhi NCR',
    },
  },
  {
    title: 'Hauz Khas → IGI Airport T3',
    pickup: {
      label: 'Hauz Khas Metro Station',
      address: 'Hauz Khas, New Delhi, Delhi 110016',
      coordinates: { latitude: 28.5434, longitude: 77.2066 },
      city: 'Delhi NCR',
    },
    destination: {
      label: 'IGI Airport Terminal 3',
      address: 'Indira Gandhi International Airport T3, New Delhi 110037',
      coordinates: { latitude: 28.5562, longitude: 77.1 },
      city: 'Delhi NCR',
    },
  },
  {
    title: 'Noida Sec 18 → Select Citywalk Saket',
    pickup: {
      label: 'Noida Sector 18',
      address: 'Sector 18 Market, Noida, Uttar Pradesh 201301',
      coordinates: { latitude: 28.5708, longitude: 77.3261 },
      city: 'Delhi NCR',
    },
    destination: {
      label: 'Select Citywalk Saket',
      address: 'District Centre, Sector 6, Saket, New Delhi 110017',
      coordinates: { latitude: 28.5286, longitude: 77.2193 },
      city: 'Delhi NCR',
    },
  },
];

export default function RideSearchPage() {
  const router = useRouter();
  const {
    pickup,
    destination,
    selectedCategories,
    includeDemoQuotes,
    setPickup,
    setDestination,
    toggleCategory,
    setLastComparison,
  } = useSearchStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async () => {
    if (!pickup || !destination) {
      setError('Select both pickup and destination.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await ridewiseApi.compareRides({
        pickup,
        destination,
        categories: selectedCategories,
        includeDemoQuotes,
      });
      setLastComparison(res);
      router.push(`/compare/${encodeURIComponent(res.searchId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-brand-navy dark:text-white">
          Ride Search — Delhi NCR
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Pick a popular Delhi NCR corridor or enter custom pickup and drop locations.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {NCR_CORRIDORS.map((corridor) => (
            <button
              key={corridor.title}
              type="button"
              onClick={() => {
                setPickup(corridor.pickup);
                setDestination(corridor.destination);
              }}
              className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-left text-xs font-semibold shadow-sm transition hover:border-brand-purpleLight dark:border-slate-800 dark:bg-slate-900"
            >
              <Compass className="mt-0.5 h-4 w-4 shrink-0 text-brand-purpleLight" />
              <span>{corridor.title}</span>
            </button>
          ))}
        </div>

        <section className="mt-6 space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <LocationInput
            label="Pickup"
            placeholder="Search pickup location"
            value={pickup}
            otherPoint={destination}
            onChange={setPickup}
            showCurrentLocation
          />
          <LocationInput
            label="Destination"
            placeholder="Search destination"
            value={destination}
            otherPoint={pickup}
            onChange={setDestination}
            accentColor="green"
          />
          <RouteMapPreview
            pickup={pickup}
            destination={destination}
            onSelectPickup={setPickup}
            onSelectDestination={setDestination}
            allowInteractivePinning
          />
          <CategorySelector selected={selectedCategories} onToggle={toggleCategory} />

          {error && (
            <p className="text-sm font-medium text-rose-600">{error}</p>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={runSearch}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-purple py-3.5 text-sm font-bold text-white hover:bg-brand-purpleLight disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Compare Fares
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </main>
      <Footer />
    </div>
  );
}
