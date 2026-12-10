import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <article className="prose prose-slate max-w-none rounded-3xl border border-slate-200 bg-white p-8 dark:prose-invert dark:border-slate-800 dark:bg-slate-900">
          <h1>RideWise Terms &amp; Conditions</h1>
          <p className="text-sm text-slate-500">Effective Date: December 2026 · India (Delhi NCR)</p>
          <h2>1. Comparison &amp; Redirection Role</h2>
          <p>
            RideWise is a fare comparison and discovery tool. RideWise does not operate vehicles, dispatch drivers, or confirm bookings.
          </p>
          <h2>2. Demo vs Live Quotes</h2>
          <p>
            Any estimate badged <strong>DEMO</strong> is illustrative for Delhi NCR preview only. Final fares, surge multipliers, tolls, and driver availability are confirmed exclusively by Uber, Ola, or Rapido inside their official apps.
          </p>
          <h2>3. Authorized Integrations</h2>
          <p>
            RideWise links solely to official provider apps and websites and does not represent an endorsement or agency relationship with Uber, Ola, or Rapido unless explicitly stated.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
