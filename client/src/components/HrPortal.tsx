import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Lock, Search, Send, ShieldCheck, Unlock, X } from 'lucide-react';
import { DEFAULT_CURRENCY } from '../constants/offerTrust';
import { api } from '../services/api';
import type { AuthUser, HrCandidateOfferView, OfferRecord } from '../types';
import { StatusBadge } from './StatusBadge';

interface HrPortalProps {
  token: string;
  user: AuthUser;
  onAnnounce: (message: string) => void;
}

export function HrPortal({ token, user, onAnnounce }: HrPortalProps) {
  const [queueOffers, setQueueOffers] = useState<OfferRecord[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(true);

  // Issue official offer form
  const [candidateEmail, setCandidateEmail] = useState('rohan.sharma@gmail.com');
  const [roleTitle, setRoleTitle] = useState('Staff Platform Engineer');
  const [ctcTotal, setCtcTotal] = useState('4500000');
  const [fixedPay, setFixedPay] = useState('3800000');
  const [variablePay, setVariablePay] = useState('700000');
  const [joiningDate, setJoiningDate] = useState('2027-02-01');
  const [issueError, setIssueError] = useState<string | null>(null);
  const [issuing, setIssuing] = useState(false);

  // Cross-offer candidate check
  const [checkEmail, setCheckEmail] = useState('rohan.sharma@gmail.com');
  const [checkedOffers, setCheckedOffers] = useState<HrCandidateOfferView[] | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoadingQueue(true);
    try {
      const res = await api.getMyOffers(token);
      setQueueOffers(res.offers);
    } catch {
      // handled gracefully
    } finally {
      setLoadingQueue(false);
    }
  }, [token]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function handleIssueOffer(e: FormEvent) {
    e.preventDefault();
    if (!candidateEmail.includes('@') || !roleTitle.trim()) {
      setIssueError('Valid candidate email and role title are required.');
      return;
    }
    setIssuing(true);
    setIssueError(null);
    try {
      const res = await api.issueOffer(token, {
        candidateEmail: candidateEmail.trim(),
        roleTitle: roleTitle.trim(),
        ctcTotal: Number(ctcTotal),
        fixedPay: Number(fixedPay),
        variablePay: Number(variablePay),
        currency: DEFAULT_CURRENCY,
        joiningDate,
      });
      onAnnounce(`Issued verified offer ${res.offer.offerCode} to ${res.offer.candidateEmail}.`);
      await loadQueue();
    } catch (err) {
      setIssueError(err instanceof Error ? err.message : 'Failed to issue offer.');
    } finally {
      setIssuing(false);
    }
  }

  async function handleVerifyDecision(offerId: string, decision: 'VERIFIED' | 'REJECTED') {
    try {
      const res = await api.verifyOffer(token, offerId, decision);
      onAnnounce(`Offer ${res.offer.offerCode} marked ${decision}.`);
      await loadQueue();
    } catch (err) {
      setIssueError(err instanceof Error ? err.message : 'Failed to update verification status.');
    }
  }

  async function handleCandidateCheck(e: FormEvent) {
    e.preventDefault();
    if (!checkEmail.includes('@')) {
      setCheckError('Enter a valid candidate email to check.');
      return;
    }
    setChecking(true);
    setCheckError(null);
    try {
      const res = await api.hrCandidateCheck(token, checkEmail);
      setCheckedOffers(res.offers);
      onAnnounce(`Found ${res.offers.length} active verified offers for ${res.candidateEmail}.`);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Candidate check failed.');
    } finally {
      setChecking(false);
    }
  }

  if (user.role !== 'HR' && user.role !== 'ADMIN') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Sign in as a <strong>Verified HR</strong> or <strong>Placement Admin</strong> using the
        1-Click Role Switcher to issue offers and run cross-offer checks.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Candidate Cross-Offer Checker */}
      <section
        aria-labelledby="hr-cross-check-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="hr-cross-check-heading" className="text-lg font-bold text-slate-900">
          Candidate Cross-Offer Checker (Consent-Gated)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Verify active competing offers held by a candidate. Compensation remains redacted unless
          the candidate grants your HR email an active Consent Pass.
        </p>

        <form onSubmit={handleCandidateCheck} className="mt-4 flex flex-wrap gap-3" noValidate>
          <div className="flex-1 min-w-[240px]">
            <label htmlFor="hr-check-email" className="sr-only">
              Candidate Email Address
            </label>
            <input
              id="hr-check-email"
              type="email"
              value={checkEmail}
              onChange={(e) => setCheckEmail(e.target.value)}
              placeholder="candidate@email.com"
              aria-describedby={checkError ? 'hr-check-error' : undefined}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            />
          </div>
          <button
            type="submit"
            disabled={checking}
            aria-busy={checking}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            {checking ? 'Checking…' : 'Run Cross-Offer Check'}
          </button>
        </form>
        {checkError && (
          <p id="hr-check-error" className="mt-2 text-xs font-semibold text-rose-700" role="alert">
            {checkError}
          </p>
        )}

        {checkedOffers && (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {checkedOffers.length === 0 ? (
              <p className="text-sm text-slate-600">No active verified offers found.</p>
            ) : (
              checkedOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-700">
                      {offer.offerCode}
                    </span>
                    <StatusBadge status={offer.candidateStatus} />
                  </div>
                  <p className="mt-1 font-bold text-slate-900">{offer.roleTitle}</p>
                  <p className="text-xs text-slate-600">{offer.companyName}</p>

                  <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                    {offer.disclosureLevel === 'FULL_BREAKDOWN' && !offer.compensationRedacted ? (
                      <div className="space-y-1 text-xs">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800 border border-emerald-200">
                          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                          Full Breakdown Unlocked
                        </div>
                        <p className="pt-1 text-slate-800">
                          Total: <strong>{offer.currency} {offer.ctcTotal?.toLocaleString()}</strong>{' '}
                          (Fixed: {offer.fixedPay?.toLocaleString()} / Var:{' '}
                          {offer.variablePay?.toLocaleString()})
                        </p>
                      </div>
                    ) : offer.disclosureLevel === 'BRACKET_PROOF' ? (
                      <div className="space-y-1 text-xs">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800 border border-emerald-200">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {offer.thresholdVerified && offer.provenMinimumCtc
                            ? `Cryptographic Bracket Proof: Verified ≥ ₹${offer.provenMinimumCtc.toLocaleString()}`
                            : 'Cryptographic Bracket Proof: Below Threshold'}
                        </div>
                        <p className="pt-1 text-slate-600">
                          Exact CTC &amp; employer identity remain zero-knowledge redacted.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1 text-xs">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-800 border border-indigo-200">
                          <Lock className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                          Existence Proof Only — [REDACTED — Request Candidate Consent]
                        </div>
                      </div>
                    )}
                    <p className="mt-2 truncate font-mono text-[11px] text-slate-500">
                      Proof HMAC: {offer.cryptographicProofHash.slice(0, 20)}…
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Issue Official Offer (Verified HR) */}
      {user.role === 'HR' && (
        <section
          aria-labelledby="hr-issue-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 id="hr-issue-heading" className="text-lg font-bold text-slate-900">
            Issue Cryptographically Signed Official Offer
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Offers issued by verified corporate HR accounts are auto-marked VERIFIED with a 100/100
            trust score.
          </p>

          <form onSubmit={handleIssueOffer} className="mt-4 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="issue-candidate-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Candidate Email
                </label>
                <input
                  id="issue-candidate-email"
                  type="email"
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  aria-describedby={issueError ? 'issue-offer-error' : undefined}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <div>
                <label htmlFor="issue-role" className="block text-xs font-semibold text-slate-700">
                  Role Title
                </label>
                <input
                  id="issue-role"
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <div>
                <label htmlFor="issue-joining" className="block text-xs font-semibold text-slate-700">
                  Joining Date
                </label>
                <input
                  id="issue-joining"
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="issue-ctc" className="block text-xs font-semibold text-slate-700">
                  Total CTC (INR)
                </label>
                <input
                  id="issue-ctc"
                  type="number"
                  value={ctcTotal}
                  onChange={(e) => setCtcTotal(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <div>
                <label htmlFor="issue-fixed" className="block text-xs font-semibold text-slate-700">
                  Fixed Pay (INR)
                </label>
                <input
                  id="issue-fixed"
                  type="number"
                  value={fixedPay}
                  onChange={(e) => setFixedPay(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              <div>
                <label htmlFor="issue-var" className="block text-xs font-semibold text-slate-700">
                  Variable Pay (INR)
                </label>
                <input
                  id="issue-var"
                  type="number"
                  value={variablePay}
                  onChange={(e) => setVariablePay(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
            </div>

            {issueError && (
              <p id="issue-offer-error" className="text-xs font-semibold text-rose-700" role="alert">
                {issueError}
              </p>
            )}

            <button
              type="submit"
              disabled={issuing}
              aria-busy={issuing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {issuing ? 'Issuing…' : 'Issue Official Offer'}
            </button>
          </form>
        </section>
      )}

      {/* Verification Queue */}
      <section
        aria-labelledby="hr-queue-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="hr-queue-heading" className="text-lg font-bold text-slate-900">
          Organization Offer Verification Queue
        </h2>
        {loadingQueue ? (
          <p className="mt-3 text-sm text-slate-600">Loading queue…</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Offer Code</th>
                  <th className="py-2 pr-4">Candidate</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Score</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queueOffers.map((offer) => (
                  <tr key={offer.id}>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-700">
                      {offer.offerCode}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700">{offer.candidateEmail}</td>
                    <td className="py-3 pr-4 font-medium text-slate-900">{offer.roleTitle}</td>
                    <td className="py-3 pr-4 font-mono text-xs">{offer.forensicScore}/100</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={offer.verificationStatus} />
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleVerifyDecision(offer.id, 'VERIFIED')}
                          aria-label={`Verify offer ${offer.offerCode}`}
                          className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleVerifyDecision(offer.id, 'REJECTED')}
                          aria-label={`Reject offer ${offer.offerCode}`}
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
