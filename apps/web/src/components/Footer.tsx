import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            RideWise — Compare. Choose. Save.
          </p>
          <p className="mt-0.5 text-xs">
            Delhi NCR Launch · Official deep-link redirection · No scraped provider data
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
          <Link href="/home" className="hover:text-brand-purple dark:hover:text-purple-300">
            Compare Rides
          </Link>
          <Link href="/settings" className="hover:text-brand-purple dark:hover:text-purple-300">
            Settings
          </Link>
          <Link href="/privacy" className="hover:text-brand-purple dark:hover:text-purple-300">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-brand-purple dark:hover:text-purple-300">
            Terms & Conditions
          </Link>
        </div>
      </div>
    </footer>
  );
}
