import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-brand-surface dark:bg-slate-950">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <article className="prose prose-slate max-w-none rounded-3xl border border-slate-200 bg-white p-8 dark:prose-invert dark:border-slate-800 dark:bg-slate-900">
          <h1>RideWise Privacy Policy</h1>
          <p className="text-sm text-slate-500">Effective Date: December 2026 · India (Delhi NCR)</p>
          <h2>1. Data Minimization</h2>
          <p>
            RideWise collects only the pickup/destination coordinates needed to compute routes and compare rides, plus optional account details (email, name, saved places) when you register.
          </p>
          <h2>2. Location Permissions</h2>
          <p>
            GPS location is accessed only when you tap &ldquo;Use current location&rdquo;. If denied, you can enter or select Delhi NCR locations manually.
          </p>
          <h2>3. Zero Payment Storage</h2>
          <p>
            RideWise does not collect, process, or store credit cards, UPI credentials, or wallet balances. Bookings are completed directly in Uber, Ola, or Rapido.
          </p>
          <h2>4. Account Deletion & Access Control</h2>
          <p>
            Personal saved locations and search history are isolated per user via Row Level Security. You may delete your account anytime from Settings.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
