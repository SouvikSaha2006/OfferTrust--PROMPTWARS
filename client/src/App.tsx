import { useState } from 'react';
import {
  BarChart3,
  Building2,
  FileCheck2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AuditLedger } from './components/AuditLedger';
import { CandidatePortal } from './components/CandidatePortal';
import { DemoAuthPanel } from './components/DemoAuthPanel';
import { FraudBlacklistPortal } from './components/FraudBlacklistPortal';
import { HrPortal } from './components/HrPortal';
import { PublicVerifierHero } from './components/PublicVerifierHero';
import { TransparencyDashboard } from './components/TransparencyDashboard';
import type { AuthUser } from './types/offertrust';

type ModuleTab = 'candidate' | 'hr' | 'audit' | 'transparency' | 'fraud';

const TABS: Array<{ id: ModuleTab; label: string; icon: typeof UserCheck }> = [
  { id: 'candidate', label: 'Candidate Portal', icon: UserCheck },
  { id: 'hr', label: 'HR & Company Portal', icon: Building2 },
  { id: 'audit', label: 'Verification & Audit Ledger', icon: FileCheck2 },
  { id: 'transparency', label: 'Transparency & CTC', icon: BarChart3 },
  { id: 'fraud', label: 'Blacklist & Fraud', icon: ShieldAlert },
];

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ModuleTab>('candidate');
  const [announcement, setAnnouncement] = useState<string>('');

  function handleLoginSuccess(loggedInUser: AuthUser, jwt: string, message: string) {
    setUser(loggedInUser);
    setToken(jwt);
    setAnnouncement(message);
    if (loggedInUser.role === 'CANDIDATE') {
      setActiveTab('candidate');
    } else if (loggedInUser.role === 'HR') {
      setActiveTab('hr');
    } else {
      setActiveTab('fraud');
    }
  }

  function handleLogout() {
    setUser(null);
    setToken(null);
    setAnnouncement('Signed out of OfferTrust.');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Executive Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-7 w-7 text-emerald-400" aria-hidden="true" />
            <div>
              <span className="text-lg font-bold tracking-tight">OfferTrust</span>
              <span className="ml-2 hidden rounded bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300 sm:inline">
                WCAG 2.1 AA
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="text-right text-xs">
                  <p className="font-semibold text-white">{user.fullName}</p>
                  <p className="text-slate-300">
                    {user.role} {user.companyName ? `• ${user.companyName}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out and switch role"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Switch Role
                </button>
              </>
            ) : (
              <span className="text-xs font-medium text-slate-300">
                Public Mode — Sign in below for role portals
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Live Status Announcements */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="mx-auto w-full max-w-7xl px-4 pt-3 sm:px-6"
      >
        {announcement && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
            {announcement}
          </div>
        )}
      </div>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-6">
        <PublicVerifierHero />

        {!user && <DemoAuthPanel onLoginSuccess={handleLoginSuccess} />}

        {/* Tabbed Module Navigation */}
        <nav aria-label="OfferTrust Modules" className="border-b border-slate-200">
          <div role="tablist" className="flex flex-wrap gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                    isSelected
                      ? 'border-indigo-600 text-indigo-700'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Active Module Panel */}
        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className="pb-12"
        >
          {activeTab === 'candidate' &&
            (user && token ? (
              <CandidatePortal token={token} user={user} onAnnounce={setAnnouncement} />
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700 shadow-sm">
                Use the <strong>1-Click Demo Role Switcher</strong> above to sign in as a Candidate
                and access the Offer Upload &amp; Consent Vault.
              </div>
            ))}

          {activeTab === 'hr' &&
            (user && token ? (
              <HrPortal token={token} user={user} onAnnounce={setAnnouncement} />
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700 shadow-sm">
                Use the <strong>1-Click Demo Role Switcher</strong> above to sign in as Verified HR
                and run Cross-Offer Checks.
              </div>
            ))}

          {activeTab === 'audit' && <AuditLedger />}
          {activeTab === 'transparency' && <TransparencyDashboard />}
          {activeTab === 'fraud' && (
            <FraudBlacklistPortal token={token} user={user} onAnnounce={setAnnouncement} />
          )}
        </div>
      </main>
    </div>
  );
}
