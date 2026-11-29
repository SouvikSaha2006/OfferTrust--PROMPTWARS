import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Gavel, MessageSquareWarning, X } from 'lucide-react';
import { api } from '../lib/api';
import type { AuthUser, BlacklistEntryRecord, FraudReportRecord } from '../types/offertrust';
import { StatusBadge } from './StatusBadge';

interface FraudBlacklistPortalProps {
  token: string | null;
  user: AuthUser | null;
  onAnnounce: (message: string) => void;
}

export function FraudBlacklistPortal({ token, user, onAnnounce }: FraudBlacklistPortalProps) {
  const [blacklist, setBlacklist] = useState<BlacklistEntryRecord[]>([]);
  const [reports, setReports] = useState<FraudReportRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Report form
  const [targetIdentifier, setTargetIdentifier] = useState('');
  const [targetType, setTargetType] = useState<'COMPANY' | 'HR' | 'CANDIDATE'>('COMPANY');
  const [category, setCategory] = useState<
    'FAKE_LETTER' | 'SALARY_INFLATION' | 'IMPERSONATION' | 'OFFER_SHOPPING_FRAUD'
  >('FAKE_LETTER');
  const [description, setDescription] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  // Admin adjudication state
  const [decisionReason, setDecisionReason] = useState<Record<string, string>>({});

  // Appeal modal state
  const [appealTarget, setAppealTarget] = useState<BlacklistEntryRecord | null>(null);
  const [appealText, setAppealText] = useState('');
  const [appealError, setAppealError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const blRes = await api.getBlacklist();
      setBlacklist(blRes.entries);
      if (token && user?.role === 'ADMIN') {
        const repRes = await api.getFraudReports(token);
        setReports(repRes.reports);
      } else {
        setReports([]);
      }
    } finally {
      setLoading(false);
    }
  }, [token, user?.role]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmitReport(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setReportError('Please sign in first to submit an evidence-backed fraud report.');
      return;
    }
    if (!targetIdentifier.trim() || description.trim().length < 10) {
      setReportError('Target identifier and a description (min 10 characters) are required.');
      return;
    }

    setSubmittingReport(true);
    setReportError(null);
    try {
      const formData = new FormData();
      formData.append('targetIdentifier', targetIdentifier.trim());
      formData.append('targetType', targetType);
      formData.append('category', category);
      formData.append('description', description.trim());
      if (evidenceText.trim()) {
        formData.append('evidenceText', evidenceText.trim());
      }
      await api.submitFraudReport(token, formData);
      onAnnounce(`Fraud report submitted against ${targetIdentifier.trim()}.`);
      setTargetIdentifier('');
      setDescription('');
      setEvidenceText('');
      await loadData();
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Failed to submit fraud report.');
    } finally {
      setSubmittingReport(false);
    }
  }

  async function handleAdjudicate(
    reportId: string,
    decision: 'VERIFIED_FRAUD' | 'DISMISSED',
  ) {
    if (!token) return;
    const reason = decisionReason[reportId]?.trim() || 'Reviewed and adjudicated by Placement Admin.';
    try {
      await api.adjudicateFraud(token, reportId, { decision, adminDecisionReason: reason });
      onAnnounce(`Fraud report adjudicated as ${decision}.`);
      await loadData();
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Adjudication failed.');
    }
  }

  async function handleSubmitAppeal(e: FormEvent) {
    e.preventDefault();
    if (!token || !appealTarget) return;
    if (appealText.trim().length < 10) {
      setAppealError('Appeal explanation must be at least 10 characters.');
      return;
    }

    setAppealError(null);
    try {
      await api.appealBlacklist(token, appealTarget.id, appealText.trim());
      onAnnounce(`Appeal submitted for ${appealTarget.entityName}.`);
      setAppealTarget(null);
      setAppealText('');
      await loadData();
    } catch (err) {
      setAppealError(err instanceof Error ? err.message : 'Failed to submit appeal.');
    }
  }

  return (
    <div className="space-y-8">
      {/* Submit Fraud Report */}
      <section
        aria-labelledby="fraud-report-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <MessageSquareWarning className="h-5 w-5 text-rose-600" aria-hidden="true" />
          <h2 id="fraud-report-heading" className="text-lg font-bold text-slate-900">
            Report Suspected Offer Fraud
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Submit evidence-backed reports against fake consultancies, forged letters, or salary
          inflation. Evidence is hashed via SHA-256.
        </p>

        <form onSubmit={handleSubmitReport} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="fraud-target" className="block text-xs font-semibold text-slate-700">
                Target Email or Company Name
              </label>
              <input
                id="fraud-target"
                type="text"
                value={targetIdentifier}
                onChange={(e) => setTargetIdentifier(e.target.value)}
                placeholder="e.g. fake-agency.com"
                aria-describedby={reportError ? 'fraud-report-error' : undefined}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
            <div>
              <label
                htmlFor="fraud-target-type"
                className="block text-xs font-semibold text-slate-700"
              >
                Entity Type
              </label>
              <select
                id="fraud-target-type"
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as typeof targetType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <option value="COMPANY">COMPANY</option>
                <option value="HR">HR</option>
                <option value="CANDIDATE">CANDIDATE</option>
              </select>
            </div>
            <div>
              <label htmlFor="fraud-category" className="block text-xs font-semibold text-slate-700">
                Fraud Category
              </label>
              <select
                id="fraud-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <option value="FAKE_LETTER">FAKE_LETTER</option>
                <option value="SALARY_INFLATION">SALARY_INFLATION</option>
                <option value="IMPERSONATION">IMPERSONATION</option>
                <option value="OFFER_SHOPPING_FRAUD">OFFER_SHOPPING_FRAUD</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="fraud-description"
              className="block text-xs font-semibold text-slate-700"
            >
              Incident Description
            </label>
            <textarea
              id="fraud-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the forged metadata, advance-fee demand, or discrepancy…"
              aria-describedby={reportError ? 'fraud-report-error' : undefined}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="fraud-evidence" className="block text-xs font-semibold text-slate-700">
              Supporting Evidence Text / Reference (Optional)
            </label>
            <input
              id="fraud-evidence"
              type="text"
              value={evidenceText}
              onChange={(e) => setEvidenceText(e.target.value)}
              placeholder="Email headers, transaction ref, or PDF metadata note"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            />
          </div>

          {reportError && (
            <p id="fraud-report-error" className="text-xs font-semibold text-rose-700" role="alert">
              {reportError}
            </p>
          )}

          <button
            type="submit"
            disabled={submittingReport}
            className="rounded-lg bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            {submittingReport ? 'Submitting…' : 'Submit Fraud Report'}
          </button>
        </form>
      </section>

      {/* Admin Adjudication Queue */}
      {user?.role === 'ADMIN' && (
        <section
          aria-labelledby="admin-adjudication-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <Gavel className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <h2 id="admin-adjudication-heading" className="text-lg font-bold text-slate-900">
              Admin Fraud Adjudication Queue
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            {reports.map((report) => (
              <div
                key={report.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{report.targetIdentifier}</span>
                    <span className="ml-2 text-xs text-slate-600">
                      ({report.targetType} • {report.category})
                    </span>
                  </div>
                  <StatusBadge status={report.status} />
                </div>
                <p className="mt-2 text-xs text-slate-700">{report.description}</p>
                {report.appealText && (
                  <p className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">
                    <strong>Appeal ({report.appealStatus}):</strong> {report.appealText}
                  </p>
                )}

                {report.status === 'UNDER_REVIEW' && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <label htmlFor={`reason-${report.id}`} className="sr-only">
                      Admin decision reason for {report.targetIdentifier}
                    </label>
                    <input
                      id={`reason-${report.id}`}
                      type="text"
                      value={decisionReason[report.id] ?? ''}
                      onChange={(e) =>
                        setDecisionReason((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      placeholder="Mandatory adjudication reason…"
                      className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAdjudicate(report.id, 'VERIFIED_FRAUD')}
                      className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      Confirm Fraud &amp; Blacklist
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAdjudicate(report.id, 'DISMISSED')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Public Blacklist Ledger */}
      <section
        aria-labelledby="blacklist-ledger-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />
          <h2 id="blacklist-ledger-heading" className="text-lg font-bold text-slate-900">
            Public Blacklist Ledger
          </h2>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600">Loading blacklist entries…</p>
        ) : blacklist.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">No active blacklist entries.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {blacklist.map((entry) => (
              <article
                key={entry.id}
                className="rounded-xl border border-rose-200 bg-rose-50/40 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{entry.entityName}</h3>
                    <p className="font-mono text-xs text-slate-600">
                      {entry.entityIdentifier} • {entry.entityType}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={entry.isActive ? 'VERIFIED_FRAUD' : 'DISMISSED'} />
                    {token && (
                      <button
                        type="button"
                        onClick={() => setAppealTarget(entry)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                      >
                        Submit Appeal
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-800">
                  <strong>Decision Reason:</strong> {entry.reason}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  Evidence SHA-256: {entry.evidenceHash}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Appeal Modal */}
      {appealTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="appeal-modal-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <h3 id="appeal-modal-title" className="text-lg font-bold text-slate-900">
                Submit Appeal — {appealTarget.entityName}
              </h3>
              <button
                type="button"
                onClick={() => setAppealTarget(null)}
                aria-label="Close appeal modal"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSubmitAppeal} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="appeal-explanation"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Appeal Explanation &amp; Remediation Evidence
                </label>
                <textarea
                  id="appeal-explanation"
                  rows={4}
                  value={appealText}
                  onChange={(e) => setAppealText(e.target.value)}
                  aria-describedby={appealError ? 'appeal-modal-error' : undefined}
                  placeholder="Provide domain verification or supporting context…"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                />
              </div>
              {appealError && (
                <p id="appeal-modal-error" className="text-xs font-semibold text-rose-700" role="alert">
                  {appealError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAppealTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  Submit Appeal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
