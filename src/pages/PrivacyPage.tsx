import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Trash2, ArrowLeft, CreditCard, MapPin, Mail } from 'lucide-react';
import { updateMetaTags } from '../utils/seo';

export default function PrivacyPage() {
  useEffect(() => {
    updateMetaTags({
      title: 'Privacy Policy & Account Deletion | UniHive Ghana',
      description: 'Learn how UniHive protects student and hostel manager data, secures Paystack transactions, and processes account deletion requests.',
      canonical: 'https://www.myunihive.com/privacy',
      robots: 'index, follow',
    });
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-amber-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <span className="text-xs font-semibold text-gray-400">Last updated: December 2026</span>
        </div>

        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-10 space-y-8">
          <div className="border-b border-gray-100 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold mb-3">
              <ShieldCheck className="w-4 h-4" /> UniHive Privacy &amp; Data Protection
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900">Privacy Policy</h1>
            <p className="text-sm text-gray-500 mt-2 leading-relaxed">
              UniHive (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) operates the student accommodation platform at{' '}
              <span className="font-semibold text-gray-700">www.myunihive.com</span>. This policy explains what data we collect,
              how we keep it secure, and how you can delete your account and personal data at any time.
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-amber-500" /> 1. Information We Collect
            </h2>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-2 leading-relaxed">
              <li>
                <strong>Account Details:</strong> Full name, email address, phone number, gender, and selected university provided during registration or profile updates.
              </li>
              <li>
                <strong>Booking &amp; Check-In Details:</strong> Room reservations, booking dates, emergency contact details, and check-in passcodes.
              </li>
              <li>
                <strong>Hostel Manager Payout Information:</strong> Bank/Mobile Money settlement details collected strictly to route hostel payouts via Paystack subaccounts.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-500" /> 2. Payment Security (Paystack)
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              All room payments are processed securely by <strong>Paystack</strong> (PCI-DSS Level 1 compliant). UniHive does not store your Mobile Money PIN, full card number, or CVV on our servers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-500" /> 3. Location &amp; Notifications
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              We use map coordinates to display hostel distances from university campuses. Push notifications (when enabled by you) are used solely to deliver booking confirmations, check-in passcodes, and account alerts.
            </p>
          </section>

          <section id="delete-account" className="bg-red-50/70 border border-red-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-red-900 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600" /> 4. Account &amp; Data Deletion
            </h2>
            <p className="text-sm text-red-800 leading-relaxed">
              You can permanently delete your UniHive account and all associated personal data at any time:
            </p>
            <ol className="list-decimal pl-5 text-sm text-red-800 space-y-1.5">
              <li>
                Sign in to your account and open your{' '}
                <Link to="/profile" className="font-bold underline hover:text-red-950">
                  Profile Settings
                </Link>
                .
              </li>
              <li>Scroll to the <strong>Delete Account</strong> section and click <strong>Request Account Deletion</strong>.</li>
              <li>Type <code className="bg-red-100 px-1.5 py-0.5 rounded font-mono font-bold">DELETE</code> and confirm to permanently erase your profile, bookings, messages, saved preferences, and notifications.</li>
            </ol>
            <p className="text-xs text-red-700 pt-1">
              If you cannot access your account, email{' '}
              <a href="mailto:support@myunihive.com" className="font-bold underline">
                support@myunihive.com
              </a>{' '}
              from your registered email address with the subject &ldquo;Account Deletion Request&rdquo; and we will erase your data within 48 hours.
            </p>
          </section>

          <section className="space-y-2 pt-2 border-t border-gray-100">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Mail className="w-4 h-4 text-amber-500" /> 5. Contact Us
            </h2>
            <p className="text-sm text-gray-600">
              For privacy questions or data requests, contact{' '}
              <a href="mailto:support@myunihive.com" className="text-amber-600 font-semibold hover:underline">
                support@myunihive.com
              </a>
              . Also see our <Link to="/terms" className="text-amber-600 font-semibold hover:underline">Terms &amp; Conditions</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
