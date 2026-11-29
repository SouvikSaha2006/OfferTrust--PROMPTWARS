import { Suspense, lazy, useCallback, useState } from 'react';
import { BarChart3, Building2, FileCheck2, ShieldAlert, UserCheck } from 'lucide-react';
import { PORTAL_TAB_META } from './constants/offerTrust';
import { AuthPortal } from './components/AuthPortal';
import { Navbar } from './components/Navbar';
import { PublicVerifier } from './components/PublicVerifier';
import type { AuthUser, PortalTabId } from './types';

const CandidatePortal = lazy(() =>
  import('./components/CandidatePortal').then((m) => ({ default: m.CandidatePortal })),
);
const HrPortal = lazy(() =>
  import('./components/HrPortal').then((m) => ({ default: m.HrPortal })),
);
const VerificationLedger = lazy(() =>
  import('./components/VerificationLedger').then((m) => ({ default: m.VerificationLedger })),
);
const TransparencyDashboard = lazy(() =>
  import('./components/TransparencyDashboard').then((m) => ({
    default: m.TransparencyDashboard,
  })),
);
const BlacklistPortal = lazy(() =>
  import('./components/BlacklistPortal').then((m) => ({ default: m.BlacklistPortal })),
);

const TAB_ICONS: Record<PortalTabId, typeof UserCheck> = {
  candidate: UserCheck,
  hr: Building2,
  audit: FileCheck2,
  transparency: BarChart3,
  fraud: ShieldAlert,
};

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTabId>('candidate');
  const [announcement, setAnnouncement] = useState<string>('');

  const handleLoginSuccess = useCallback(
    (loggedInUser: AuthUser, jwt: string, message: string) => {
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
    },
    [],
  );

  const handleLogout = useCallback(() => {
    setUser(null);
    setToken(null);
    setAnnouncement('Signed out of OfferTrust.');
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Navbar user={user} onLogout={handleLogout} />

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

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-6 focus:outline-none"
      >
        <PublicVerifier />

        {!user && <AuthPortal onLoginSuccess={handleLoginSuccess} />}

        <nav aria-label="OfferTrust Modules" className="border-b border-slate-200">
          <div role="tablist" aria-label="OfferTrust Portal Tabs" className="flex flex-wrap gap-1">
            {PORTAL_TAB_META.map((tab) => {
              const Icon = TAB_ICONS[tab.id];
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

        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className="pb-12"
        >
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-slate-200 bg-white p-6 text-sm font-medium text-slate-600 shadow-sm"
              >
                Loading portal...
              </div>
            }
          >
            {activeTab === 'candidate' &&
              (user && token ? (
                <CandidatePortal token={token} user={user} onAnnounce={setAnnouncement} />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700 shadow-sm">
                  Use the <strong>1-Click Demo Role Login</strong> above to sign in as a Candidate
                  and access the Offer Upload &amp; Consent Vault.
                </div>
              ))}

            {activeTab === 'hr' &&
              (user && token ? (
                <HrPortal token={token} user={user} onAnnounce={setAnnouncement} />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700 shadow-sm">
                  Use the <strong>1-Click Demo Role Login</strong> above to sign in as Verified HR
                  and run Cross-Offer Checks.
                </div>
              ))}

            {activeTab === 'audit' && <VerificationLedger />}
            {activeTab === 'transparency' && <TransparencyDashboard />}
            {activeTab === 'fraud' && (
              <BlacklistPortal token={token} user={user} onAnnounce={setAnnouncement} />
            )}
          </Suspense>
        </div>
      </main>
    </div>
  );
}
