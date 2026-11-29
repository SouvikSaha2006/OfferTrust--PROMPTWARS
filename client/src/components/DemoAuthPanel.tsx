import { useState, type FormEvent } from 'react';
import { Building2, LogIn, Shield, UserCheck, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import type { AuthUser } from '../types/offertrust';

interface DemoAuthPanelProps {
  onLoginSuccess: (user: AuthUser, token: string, message: string) => void;
}

const DEMO_PERSONAS = [
  {
    label: 'Candidate',
    displayName: 'Rohan Sharma',
    subtitle: 'View offers, upload PDF, manage consent passes',
    email: 'rohan.sharma@gmail.com',
    icon: UserCheck,
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  {
    label: 'Verified HR',
    displayName: 'Priya Nair @ Razorpay',
    subtitle: 'Issue official offers, verify pending letters, run candidate check',
    email: 'priya.nair@razorpay.com',
    icon: Building2,
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    label: 'Placement Admin',
    displayName: 'Siddharth Menon',
    subtitle: 'Adjudicate fraud reports, manage blacklist & appeals, view audit trail',
    email: 'admin@offertrust.io',
    icon: Shield,
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
] as const;

type AuthMode = 'signin' | 'register';

export function DemoAuthPanel({ onLoginSuccess }: DemoAuthPanelProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('signin');

  // Sign In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Create Account state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'CANDIDATE' | 'HR'>('CANDIDATE');
  const [regCompanyName, setRegCompanyName] = useState('');

  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function performLogin(targetEmail: string, targetPassword: string) {
    setLoadingAction(targetEmail);
    setError(null);
    try {
      const res = await api.login(targetEmail, targetPassword);
      onLoginSuccess(res.user, res.token, `Signed in as ${res.user.fullName} (${res.user.role}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoadingAction(null);
    }
  }

  function handleSignInSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    void performLogin(email, password);
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    if (regFullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!regEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (regRole === 'HR' && regCompanyName.trim().length < 2) {
      setError('Company name is required for HR Recruiter accounts.');
      return;
    }

    setLoadingAction('register');
    setError(null);
    try {
      const res = await api.register({
        fullName: regFullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        role: regRole,
        ...(regRole === 'HR' ? { companyName: regCompanyName.trim() } : {}),
      });
      onLoginSuccess(
        res.user,
        res.token,
        `Account created and signed in as ${res.user.fullName} (${res.user.role}).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <section aria-labelledby="demo-auth-heading" className="space-y-6">
      <div>
        <h2 id="demo-auth-heading" className="text-lg font-bold text-slate-900">
          1-Click Demo Role Login
        </h2>
        <p className="text-sm text-slate-600">
          Select a pre-seeded persona for instant testing, or sign in / create a new account below.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {DEMO_PERSONAS.map((persona) => {
          const Icon = persona.icon;
          const isLoading = loadingAction === persona.email;
          return (
            <button
              key={persona.email}
              type="button"
              disabled={loadingAction !== null}
              onClick={() => void performLogin(persona.email, 'OfferTrust@2026')}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-60"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${persona.badge}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {persona.label}
                  </span>
                </div>
                <p className="mt-3 text-base font-bold text-slate-900">{persona.displayName}</p>
                <p className="mt-1 text-xs text-slate-600">{persona.subtitle}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-indigo-700">
                <span className="font-mono text-slate-500">{persona.email}</span>
                <span>{isLoading ? 'Signing in…' : '1-Click Login →'}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Manual Sign In / Create Account Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div role="tablist" aria-label="Authentication Mode" className="flex gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            role="tab"
            id="auth-tab-signin"
            aria-selected={authMode === 'signin'}
            aria-controls="auth-panel-signin"
            onClick={() => {
              setAuthMode('signin');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
              authMode === 'signin'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            id="auth-tab-register"
            aria-selected={authMode === 'register'}
            aria-controls="auth-panel-register"
            onClick={() => {
              setAuthMode('register');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
              authMode === 'register'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Account
          </button>
        </div>

        {authMode === 'signin' ? (
          <form
            id="auth-panel-signin"
            role="tabpanel"
            aria-labelledby="auth-tab-signin"
            onSubmit={handleSignInSubmit}
            className="mt-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  aria-describedby={error ? 'auth-form-error' : undefined}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  aria-describedby={error ? 'auth-form-error' : undefined}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <button
                type="submit"
                disabled={loadingAction !== null}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                {loadingAction === email && email ? 'Signing in…' : 'Sign In'}
              </button>
            </div>
          </form>
        ) : (
          <form
            id="auth-panel-register"
            role="tabpanel"
            aria-labelledby="auth-tab-register"
            onSubmit={handleRegisterSubmit}
            className="mt-4 space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="register-fullname"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="register-fullname"
                  type="text"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  aria-describedby={error ? 'auth-form-error' : undefined}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <div>
                <label
                  htmlFor="register-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="register-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="aarav@company.com"
                  aria-describedby={error ? 'auth-form-error' : undefined}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="register-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password (min 8 chars)
                </label>
                <input
                  id="register-password"
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  aria-describedby={error ? 'auth-form-error' : undefined}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <div>
                <label htmlFor="register-role" className="block text-xs font-semibold text-slate-700">
                  Account Role
                </label>
                <select
                  id="register-role"
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as 'CANDIDATE' | 'HR')}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  <option value="CANDIDATE">Candidate</option>
                  <option value="HR">HR Recruiter</option>
                </select>
              </div>
              {regRole === 'HR' && (
                <div>
                  <label
                    htmlFor="register-company"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Company Name
                  </label>
                  <input
                    id="register-company"
                    type="text"
                    value={regCompanyName}
                    onChange={(e) => setRegCompanyName(e.target.value)}
                    placeholder="TechCorp India"
                    aria-describedby={error ? 'auth-form-error' : undefined}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loadingAction !== null}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              {loadingAction === 'register' ? 'Creating Account…' : 'Create Account'}
            </button>
          </form>
        )}

        {error && (
          <p id="auth-form-error" className="mt-3 text-xs font-semibold text-rose-700" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
