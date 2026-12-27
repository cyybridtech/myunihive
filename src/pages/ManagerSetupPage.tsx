import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Landmark, Building2, CheckCircle2, AlertCircle, User, Phone, Mail, Eye, EyeOff } from 'lucide-react';
import { getManagerInvite, completeManagerSetup } from '../api/api.js';
import { useAuth } from '../context/AuthContext';
import { updateMetaTags } from '../utils/seo';

export default function ManagerSetupPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [loadingInvite, setLoadingInvite] = useState(true);
  const [inviteError, setInviteError] = useState('');
  const [invite, setInvite] = useState<any>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    updateMetaTags({
      title: 'Confidential Hostel Manager Setup | UniHive',
      robots: 'noindex, nofollow',
    });

    if (!token) {
      setInviteError('Missing setup token. Please open the full confidential link sent to you by UniHive Admin.');
      setLoadingInvite(false);
      return;
    }

    getManagerInvite(token)
      .then((res: any) => {
        if (res?.status === 'success' && res.invite) {
          setInvite(res.invite);
          setFullName(res.invite.full_name || '');
          setEmail(res.invite.email || '');
          setPhone(res.invite.phone || '');
        } else {
          setInviteError(res?.message || 'This setup link is invalid or has expired.');
        }
      })
      .catch((err: any) => {
        setInviteError(err?.message || 'Unable to verify setup link.');
      })
      .finally(() => setLoadingInvite(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!email.trim()) {
      return setSubmitError('Email address is required.');
    }
    if (password.length < 6) {
      return setSubmitError('Password must be at least 6 characters.');
    }
    if (!invite?.existing_account && password !== confirmPassword) {
      return setSubmitError('Passwords do not match.');
    }
    if (!bankCode || !accountNumber.trim()) {
      return setSubmitError('Please enter your Bank or Mobile Money payout details so Paystack can settle your bookings.');
    }

    setSubmitting(true);
    try {
      const res: any = await completeManagerSetup({
        token,
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        gender,
        password,
        bank_code: bankCode,
        account_number: accountNumber.trim()
      });

      if (res?.status === 'success') {
        if (res.user) {
          const userWithToken = { ...res.user, ...(res.token ? { token: res.token } : {}) };
          localStorage.setItem('user', JSON.stringify(userWithToken));
          updateUser(userWithToken);
        }
        setSuccessMsg(res.message || 'Manager setup complete! Redirecting to your dashboard...');
        setTimeout(() => {
          navigate('/manager', { replace: true });
        }, 1200);
      } else {
        setSubmitError(res?.message || 'Could not complete setup.');
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'Network error while completing setup.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInvite) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-gray-500 font-medium">Verifying your confidential setup link...</p>
        </div>
      </div>
    );
  }

  if (inviteError) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-red-200 p-8 shadow-sm text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Setup Link Unavailable</h1>
          <p className="text-sm text-gray-600">{inviteError}</p>
          <Link
            to="/login"
            className="inline-block w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition-colors"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="bg-gray-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-gray-800">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold mb-3">
            <ShieldCheck className="w-4 h-4" /> Confidential Hostel Manager Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Complete Your Hostel Setup</h1>
          <p className="text-sm text-gray-300 mt-2 leading-relaxed">
            Your credentials and bank/Mobile Money payout details entered here are encrypted and stored privately—UniHive admins never see your password.
          </p>
          <div className="mt-5 p-4 rounded-2xl bg-white/10 border border-white/10 flex items-center gap-3">
            <Building2 className="w-6 h-6 text-amber-400 shrink-0" />
            <div>
              <p className="text-xs text-gray-300 uppercase tracking-wider font-semibold">Assigned Property</p>
              <p className="text-base font-bold text-white">{invite?.hostel_name}</p>
              {invite?.hostel_address && <p className="text-xs text-gray-300">{invite.hostel_address}</p>}
            </div>
          </div>
        </div>

        {/* Setup Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
          {submitError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {invite?.existing_account && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm">
              <strong>Existing Account Detected:</strong> An account already exists for <strong>{email}</strong>. Enter your existing UniHive password below to link <strong>{invite.hostel_name}</strong> to your dashboard.
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-500" /> 1. Private Account Access
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              {!invite?.existing_account && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                      placeholder="Your full name"
                    />
                  </div>
                </div>
              )}

              <div className={invite?.existing_account ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Manager Email *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    readOnly={Boolean(invite?.email)}
                    onChange={e => setEmail(e.target.value)}
                    className={`w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none ${invite?.email ? 'bg-gray-100 text-gray-600' : 'bg-gray-50'}`}
                    placeholder="manager@example.com"
                  />
                </div>
              </div>

              {!invite?.existing_account && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                        placeholder="024 000 0000"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Gender</label>
                    <select
                      value={gender}
                      onChange={e => setGender(e.target.value as 'male' | 'female')}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                </>
              )}

              <div className={invite?.existing_account ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {invite?.existing_account ? 'Existing Account Password *' : 'Create Private Password *'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-4 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    placeholder="Min. 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {!invite?.existing_account && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm Password *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    placeholder="Repeat password"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 space-y-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-amber-500" /> 2. Confidential Payout Account (Paystack)
            </h2>
            <p className="text-xs text-gray-500">
              Booking payments from students will settle directly into this Bank or Mobile Money account via Paystack.
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Bank / MoMo Network *</label>
                <select
                  required
                  value={bankCode}
                  onChange={e => setBankCode(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                >
                  <option value="">Select Option</option>
                  <optgroup label="Mobile Money">
                    <option value="MTN">MTN Mobile Money</option>
                    <option value="VOD">Vodafone Cash / Telecel</option>
                    <option value="ATL">AirtelTigo Money</option>
                  </optgroup>
                  <optgroup label="Traditional Banks (Ghana GHIPSS)">
                    <option value="130100">Ecobank Ghana Limited</option>
                    <option value="040100">GCB Bank Limited</option>
                    <option value="240100">Fidelity Bank Ghana Limited</option>
                    <option value="030100">Absa Bank Ghana Ltd</option>
                    <option value="190100">Stanbic Bank Ghana Limited</option>
                    <option value="280100">Access Bank Ghana</option>
                    <option value="230100">Guaranty Trust Bank (GTBank)</option>
                    <option value="120100">Zenith Bank Ghana</option>
                    <option value="060100">United Bank for Africa (UBA)</option>
                    <option value="140100">CalBank PLC</option>
                    <option value="340100">Consolidated Bank Ghana (CBG)</option>
                    <option value="020100">Standard Chartered Bank Ghana</option>
                    <option value="080100">ADB Bank Limited</option>
                    <option value="110100">Republic Bank (GH) Limited</option>
                    <option value="170100">First Atlantic Bank Limited</option>
                    <option value="330100">First National Bank Ghana</option>
                    <option value="090100">Société Générale Ghana</option>
                    <option value="180100">Prudential Bank Limited</option>
                    <option value="200100">FBNBank Ghana Limited</option>
                    <option value="210100">Bank of Africa Ghana</option>
                    <option value="360100">OmniBSIC Bank Ghana</option>
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Account / MoMo Number *</label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={e => setAccountNumber(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  placeholder="e.g. 0540000000 or Bank Account No."
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-amber-500/25 transition-all cursor-pointer"
          >
            {submitting ? 'Verifying with Paystack & Activating...' : 'Complete Setup & Open Manager Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
