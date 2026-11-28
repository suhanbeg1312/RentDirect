import { useEffect, useState } from 'react';
import { Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import type { UserRole } from '../shared/types.ts';

interface AuthPageProps {
  initialMode?: 'login' | 'register' | 'admin';
  defaultRole?: UserRole;
}

export function AuthPage({
  initialMode = 'login',
  defaultRole = 'student',
}: AuthPageProps) {
  const {
    loginWithCredentials,
    registerAccount,
    demoLogin,
    claimAdmin,
    loginAdmin,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'register' | 'admin'>(initialMode);
  const [role, setRole] = useState<'student' | 'owner'>(
    defaultRole === 'owner' ? 'owner' : 'student',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [college, setCollege] = useState(
    'KCC Institute of Technology & Management',
  );
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminStatus, setAdminStatus] = useState<{
    hasEnvPasscode: boolean;
    isClaimed: boolean;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (defaultRole === 'owner' || defaultRole === 'student') {
      setRole(defaultRole);
    }
  }, [defaultRole]);

  useEffect(() => {
    if (tab !== 'admin') return;
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data) => setAdminStatus(data))
      .catch(() => setAdminStatus({ hasEnvPasscode: false, isClaimed: false }));
  }, [tab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      setSubmitting(true);
      await loginWithCredentials(email, password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      setSubmitting(true);
      await registerAccount({
        name,
        email,
        password,
        role,
        phoneNumber,
        college: role === 'student' ? college : undefined,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      setSubmitting(true);
      if (adminStatus && !adminStatus.hasEnvPasscode && !adminStatus.isClaimed) {
        await claimAdmin(adminPasscode);
      } else {
        await loginAdmin(adminPasscode);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Admin authentication failed.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Auth Card */}
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-display font-semibold text-slate-900 tracking-tight">
              Access RentDirect
            </h1>
            <p className="text-sm text-slate-600">
              Sign in or create an account as a student, property owner, or
              admin moderator.
            </p>
          </div>

          {/* Segmented Tab Bar */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: 'login', label: 'Sign In' },
                { id: 'register', label: 'Create Account' },
                { id: 'admin', label: 'Admin Review' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setErrorMsg(null);
                }}
                className={`py-2 px-3 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#29101b] text-[#fff6f8] border border-[#5e2239] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="w-full h-11 px-3.5 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`py-2.5 px-3 text-xs font-semibold rounded-lg border cursor-pointer ${
                    role === 'student'
                      ? 'bg-teal-50 text-teal-900 border-teal-400'
                      : 'bg-[#1e0e15] text-slate-700 border-slate-300'
                  }`}
                >
                  I am a Student
                </button>
                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={`py-2.5 px-3 text-xs font-semibold rounded-lg border cursor-pointer ${
                    role === 'owner'
                      ? 'bg-teal-50 text-teal-900 border-teal-400'
                      : 'bg-[#1e0e15] text-slate-700 border-slate-300'
                  }`}
                >
                  I am a PG Owner
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Full Name *
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Phone Number {role === 'owner' ? '*' : '(optional)'}
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required={role === 'owner'}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Email Address *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                />
              </div>

              {role === 'student' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-college"
                    className="block text-xs font-medium text-slate-700"
                  >
                    College / University
                  </label>
                  <input
                    id="reg-college"
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password (minimum 8 characters) *
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {submitting
                  ? 'Creating Account...'
                  : `Register as ${role === 'owner' ? 'Property Owner' : 'Student'}`}
              </button>
            </form>
          )}

          {tab === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              {adminStatus &&
              !adminStatus.hasEnvPasscode &&
              !adminStatus.isClaimed ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-xs text-slate-700">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <ShieldCheck className="w-4 h-4 text-teal-400" />
                    <span>First-Run Admin Setup</span>
                  </div>
                  <p>
                    No server-side <code>ADMIN_PASSCODE</code> is configured and
                    no moderator credential has been claimed yet. Choose a
                    passcode (minimum 8 characters) to claim the Admin Review
                    Dashboard. Once claimed, this setup form locks permanently.
                  </p>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-start gap-2.5 text-xs text-slate-700">
                  <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    Enter the administrator passcode to access listing moderation
                    and rule-based review flags.
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-passcode"
                  className="block text-xs font-medium text-slate-700"
                >
                  {adminStatus &&
                  !adminStatus.hasEnvPasscode &&
                  !adminStatus.isClaimed
                    ? 'Choose Initial Admin Passcode (min 8 chars)'
                    : 'Admin Passcode'}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  minLength={8}
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full h-11 px-3.5 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {submitting
                  ? 'Verifying...'
                  : adminStatus &&
                      !adminStatus.hasEnvPasscode &&
                      !adminStatus.isClaimed
                    ? 'Claim & Open Admin Dashboard'
                    : 'Sign In as Admin Moderator'}
              </button>
            </form>
          )}
        </div>

        {/* Right: Clearly Labelled Development Demo Mode */}
        <aside className="lg:col-span-5 bg-[radial-gradient(ellipse_at_top_right,_#29101b_0%,_#180b10_72%)] border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
              <UserCheck className="w-4 h-4" />
              <span>Development Demo Mode</span>
            </div>
            <h2 className="text-xl font-display font-semibold text-slate-900">
              Preview Dashboards Instantly
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Use these clearly labelled demo accounts to explore the Student
              Dashboard or Property Owner Management without registering first.
              Real registered accounts use server-side salted scrypt password
              hashing and in-memory signed tokens.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void demoLogin('student')}
              className="w-full text-left p-4 bg-[#14090e] border border-slate-200 hover:border-teal-400 rounded-xl transition-all cursor-pointer space-y-1 shadow-xs"
            >
              <div className="text-sm font-semibold text-slate-900">
                Enter as Demo Student
              </div>
              <div className="text-xs text-slate-500">
                Test saved shortlists, owner contact reveal, and timestamped
                move-in records.
              </div>
            </button>

            <button
              type="button"
              onClick={() => void demoLogin('owner')}
              className="w-full text-left p-4 bg-[#14090e] border border-slate-200 hover:border-teal-400 rounded-xl transition-all cursor-pointer space-y-1 shadow-xs"
            >
              <div className="text-sm font-semibold text-slate-900">
                Enter as Demo Property Owner
              </div>
              <div className="text-xs text-slate-500">
                Manage sample listings, update rent &amp; cost confidence tags,
                attach 360° panoramas, and inspect review flags.
              </div>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
