import { useCallback, useState, type FormEvent } from 'react';
import { CheckCircle2, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SAMPLE_OFFER_CODE } from '../constants/offerTrust';
import { api } from '../services/api';
import type { PublicVerificationResult } from '../types';
import { StatusBadge } from './StatusBadge';

export function PublicVerifier() {
  const [offerCode, setOfferCode] = useState(SAMPLE_OFFER_CODE);
  const [result, setResult] = useState<PublicVerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleVerify = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (!offerCode.trim()) {
        setError('Please enter an Offer Code (e.g. OT-2026-8841).');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await api.publicVerify(offerCode);
        setResult(data);
      } catch (err) {
        setResult(null);
        setError(err instanceof Error ? err.message : 'Unable to verify offer code.');
      } finally {
        setLoading(false);
      }
    },
    [offerCode],
  );

  return (
    <section
      aria-labelledby="hero-verifier-heading"
      className="rounded-2xl bg-slate-900 px-6 py-8 text-white shadow-lg sm:px-8"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Zero-Trust Cryptographic Offer Verification
          </div>
          <h1 id="hero-verifier-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Verify any employment offer in seconds.
          </h1>
          <p className="text-sm text-slate-300">
            Instant SHA-256 document verification, consent-gated compensation disclosure, and
            tamper-evident fraud governance for candidates, HR teams, and placement admins.
          </p>
        </div>

        <form
          onSubmit={handleVerify}
          className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-800/80 p-4"
          noValidate
        >
          <label
            htmlFor="public-offer-code"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            Public Offer Verifier Bar
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="public-offer-code"
              type="text"
              value={offerCode}
              onChange={(e) => setOfferCode(e.target.value)}
              placeholder={`e.g. ${SAMPLE_OFFER_CODE}`}
              aria-describedby={error ? 'public-verifier-error' : undefined}
              className="flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Checking…' : 'Verify'}
            </button>
          </div>
          {error && (
            <p id="public-verifier-error" className="mt-2 text-xs font-medium text-rose-300" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>

      {result && (
        <div
          className="mt-6 rounded-xl border border-slate-700 bg-slate-800/90 p-4 text-sm"
          role="region"
          aria-label="Public verification result"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {result.authenticityBadge === 'VERIFIED_AUTHENTIC' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-amber-400" aria-hidden="true" />
              )}
              <span className="font-mono font-semibold text-white">{result.offerCode}</span>
              <span className="text-slate-300">
                {result.companyName} — {result.roleTitle}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={result.authenticityBadge} />
              <span className="rounded-md bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-200">
                Trust Score: {result.forensicScore}/100
              </span>
            </div>
          </div>
          <div className="mt-3 grid gap-2 text-xs text-slate-300 sm:grid-cols-3">
            <div>
              <span className="font-semibold text-slate-400">Issuer Org: </span>
              {result.issuerVerified ? 'Verified Corporate Domain' : 'Unverified Issuer'}
            </div>
            <div className="truncate">
              <span className="font-semibold text-slate-400">Doc SHA-256: </span>
              <span className="font-mono">{result.documentSha256.slice(0, 18)}…</span>
            </div>
            <div className="truncate">
              <span className="font-semibold text-slate-400">Audit Chain: </span>
              <span className="font-mono">
                {result.auditChainHash ? `${result.auditChainHash.slice(0, 18)}…` : 'Genesis'}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
