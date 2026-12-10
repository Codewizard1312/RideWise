'use client';

import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { LocationPoint } from '@ridewise/shared-types';
import { Footer } from '@/components/Footer';
import { LocationInput } from '@/components/LocationInput';
import { Navbar } from '@/components/Navbar';
import { EmptyState, ErrorState } from '@/components/States';
import { ridewiseApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function FavouritesPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const [label, setLabel] = useState('Home');
  const [tag, setTag] = useState<'home' | 'work' | 'other'>('home');
  const [location, setLocation] = useState<LocationPoint | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const favQuery = useQuery({
    queryKey: ['favourites'],
    queryFn: () => ridewiseApi.getFavouriteLocations(),
    enabled: Boolean(user),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (!location) throw new Error('Pick a location from search or map pin');
      return ridewiseApi.createFavouriteLocation({ label, tag, location });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favourites'] });
      setLocation(null);
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : 'Unable to save location');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ridewiseApi.deleteFavouriteLocation(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favourites'] }),
  });

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-brand-navy dark:text-white">
          Favourite Locations
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Save Home, Work, and frequent Delhi NCR stops for one-tap comparisons.
        </p>

        {!user ? (
          <div className="mt-6">
            <EmptyState
              title="Sign in to manage saved locations"
              description="Favourite places are tied to your RideWise account and protected by Row Level Security."
              action={
                <Link
                  href="/login"
                  className="rounded-xl bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Log in
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
              <h2 className="text-base font-bold">Add Saved Place</h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-500">
                    Label
                  </label>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-500">
                    Category Tag
                  </label>
                  <select
                    value={tag}
                    onChange={(e) =>
                      setTag(e.target.value as 'home' | 'work' | 'other')
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="home">Home</option>
                    <option value="work">Work</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <LocationInput
                  label="Place"
                  placeholder="Search Delhi NCR address"
                  value={location}
                  onChange={setLocation}
                />

                {formError && (
                  <p className="text-xs font-medium text-rose-600">{formError}</p>
                )}

                <button
                  type="button"
                  disabled={createMutation.isPending}
                  onClick={() => createMutation.mutate()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-purple py-2.5 text-sm font-bold text-white hover:bg-brand-purpleLight disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  Save Location
                </button>
              </div>
            </section>

            <section className="space-y-3 lg:col-span-7">
              {favQuery.isError && (
                <ErrorState message="Could not load favourite locations." />
              )}
              {favQuery.data?.items.length ? (
                favQuery.data.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start gap-3">
                      <Bookmark className="mt-0.5 h-5 w-5 text-brand-purpleLight" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {item.label}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {item.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.location.address}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(item.id)}
                      aria-label={`Delete ${item.label}`}
                      className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No saved places yet"
                  description="Add your Home or Office location on the left to speed up daily comparisons."
                />
              )}
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
