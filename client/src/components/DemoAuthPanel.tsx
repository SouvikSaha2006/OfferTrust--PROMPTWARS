import { useState, type FormEvent } from 'react';
import { Building2, Shield, UserCheck } from 'lucide-react';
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

export function DemoAuthPanel({ onLoginSuccess }: DemoAuthPanelProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function performLogin(targetEmail: string, targetPassword: string) {
    setLoadingEmail(targetEmail);
    setError(null);
    try {
      const res = await api.login(targetEmail, targetPassword);
      onLoginSuccess(res.user, res.token, `Signed in as ${res.user.fullName} (${res.user.role}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoadingEmail(null);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    void performLogin(email, password);
  }

  return (
    <section aria-labelledby="demo-auth-heading" className="space-y-6">
      <div>
        <h2 id="demo-auth-heading" className="text-lg font-bold text-slate-900">
          1-Click Demo Role Switcher
        </h2>
        <p className="text-sm text-slate-600">
          Select a pre-seeded persona to explore Candidate, Verified HR, or Placement Admin
          workflows immediately.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {DEMO_PERSONAS.map((persona) => {
          const Icon = persona.icon;
          const isLoading = loadingEmail === persona.email;
          return (
            <button
              key={persona.email}
              type="button"
              disabled={loadingEmail !== null}
              onClick={() => void performLogin(persona.email, 'OfferTrust@2026')}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-60"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${persona.badge}`}>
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

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        noValidate
      >
        <h3 className="text-sm font-bold text-slate-900">Or Sign In with Credentials</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 sm:items-end">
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
              aria-describedby={error ? 'login-form-error' : undefined}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              aria-describedby={error ? 'login-form-error' : undefined}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            />
          </div>
          <button
            type="submit"
            disabled={loadingEmail !== null}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            {loadingEmail === email ? 'Signing in…' : 'Sign In'}
          </button>
        </div>
        {error && (
          <p id="login-form-error" className="mt-3 text-xs font-semibold text-rose-700" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
