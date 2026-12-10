'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { EmptyState } from '@/components/States';
import { useSearchStore } from '@/store/search-store';

export default function CompareIndexPage() {
  const router = useRouter();
  const lastComparison = useSearchStore((s) => s.lastComparison);

  useEffect(() => {
    if (lastComparison?.searchId) {
      router.replace(`/compare/${encodeURIComponent(lastComparison.searchId)}`);
    }
  }, [lastComparison, router]);

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <EmptyState
          title="No active fare comparison"
          description="Select a pickup and destination to compare Uber, Ola, and Rapido fares."
          action={
            <Link
              href="/home"
              className="rounded-xl bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white"
            >
              Start a Comparison
            </Link>
          }
        />
      </main>
      <Footer />
    </div>
  );
}
