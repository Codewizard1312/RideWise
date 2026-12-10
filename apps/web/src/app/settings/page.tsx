'use client';

import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ThemeMode } from '@ridewise/shared-types';
import { CategorySelector } from '@/components/CategorySelector';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ridewiseApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { useSearchStore } from '@/store/search-store';
import { useThemeStore } from '@/store/theme-store';

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const {
    selectedCategories,
    toggleCategory,
    includeDemoQuotes,
    setIncludeDemoQuotes,
  } = useSearchStore();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDeleteAccount = async () => {
    await ridewiseApi.deleteAccount();
    logout();
    router.push('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-brand-navy dark:text-white">
          Settings & Preferences
        </h1>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Appearance</h2>
          <div className="mt-3 flex gap-2">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${
                  theme === mode
                    ? 'bg-brand-purple text-white'
                    : 'border border-slate-200 dark:border-slate-700'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Default Ride Categories</h2>
          <div className="mt-3">
            <CategorySelector
              selected={selectedCategories}
              onToggle={toggleCategory}
            />
          </div>

          <label className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold">Show DEMO estimates when live APIs are unconfigured</p>
              <p className="text-xs text-slate-500">
                All demo fares are clearly badged DEMO. Disable to view LINK_ONLY provider links.
              </p>
            </div>
            <input
              type="checkbox"
              checked={includeDemoQuotes}
              onChange={(e) => setIncludeDemoQuotes(e.target.checked)}
              className="h-5 w-5 accent-brand-purple"
            />
          </label>
        </section>

        {user && (
          <section className="rounded-3xl border border-rose-200 bg-rose-50/60 p-6 dark:border-rose-900/50 dark:bg-rose-950/20">
            <h2 className="text-base font-bold text-rose-900 dark:text-rose-200">
              Account & Data Deletion
            </h2>
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
              Permanently remove your profile, preferences, and saved locations.
            </p>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                Delete My Account
              </button>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
                >
                  Confirm Permanent Deletion
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
