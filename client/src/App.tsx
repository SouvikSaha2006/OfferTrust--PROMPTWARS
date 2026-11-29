import { FileCheck2, Lock, ShieldCheck, ShieldAlert } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-7 w-7 text-emerald-400" />
            <span className="text-xl font-semibold tracking-tight">OfferTrust</span>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            Cryptographic Verification Platform
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        <div className="max-w-2xl space-y-5">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Zero-trust offer verification for candidates &amp; HR teams.
          </h1>
          <p className="text-lg text-slate-400">
            Verify employment offer letters cryptographically, control compensation disclosure via
            time-bound consent grants, and flag forged documents with tamper-evident audit chains.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <FileCheck2 className="h-6 w-6 text-emerald-400" />
            <h2 className="mt-4 font-semibold text-white">SHA-256 Forensics</h2>
            <p className="mt-2 text-sm text-slate-400">
              Every offer letter is hashed and scored for issuer domain authenticity and metadata
              integrity.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <Lock className="h-6 w-6 text-sky-400" />
            <h2 className="mt-4 font-semibold text-white">Consent-First Sharing</h2>
            <p className="mt-2 text-sm text-slate-400">
              Candidates grant revocable, expiring permissions before any HR team views
              compensation details.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <ShieldAlert className="h-6 w-6 text-amber-400" />
            <h2 className="mt-4 font-semibold text-white">Fraud &amp; Blacklist Ledger</h2>
            <p className="mt-2 text-sm text-slate-400">
              Moderated fraud reports, appeals, and chained audit logs protect both applicants and
              employers.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
