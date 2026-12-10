'use client';

import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { EmptyState } from '@/components/States';
import { ridewiseApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [defaultCity, setDefaultCity] = useState(user?.defaultCity ?? 'Delhi NCR');
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName ?? '');
      setPhoneNumber(user.phoneNumber ?? '');
      setDefaultCity(user.defaultCity ?? 'Delhi NCR');
    }
  }, [user]);

  const mutation = useMutation({
    mutationFn: () =>
      ridewiseApi.updateProfile({
        fullName: fullName.trim() || null,
        phoneNumber: phoneNumber.trim() || null,
        defaultCity: defaultCity.trim() || 'Delhi NCR',
      }),
    onSuccess: (updated) => {
      updateUser(updated);
      setSavedBanner(true);
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Unable to update profile');
    },
  });

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-brand-navy dark:text-white">
          User Profile
        </h1>

        {!user ? (
          <div className="mt-6">
            <EmptyState
              title="Sign in to view your profile"
              description="Manage your account details and preferred city."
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
          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-purple/10 text-brand-purple dark:bg-purple-500/20 dark:text-purple-300">
                <User className="h-6 w-6" />
              </span>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{user.email}</p>
                <p className="text-xs uppercase text-slate-500">Role: {user.role}</p>
              </div>
            </div>

            {savedBanner && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Profile updated successfully.
              </div>
            )}
            {error && (
              <p className="mt-4 text-xs font-semibold text-rose-600">{error}</p>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Phone Number (optional)
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+919876543210"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Default City
                </label>
                <input
                  type="text"
                  value={defaultCity}
                  onChange={(e) => setDefaultCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-brand-purple hover:underline dark:text-purple-400"
                >
                  Open App Settings →
                </Link>
                <button
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate()}
                  className="rounded-xl bg-brand-purple px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-purpleLight disabled:opacity-60"
                >
                  Save Profile
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
