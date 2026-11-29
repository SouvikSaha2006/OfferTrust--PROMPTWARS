import { useCallback, useEffect, useState, type DragEvent, type FormEvent } from 'react';
import { Award, Check, Copy, FileUp, KeyRound, QrCode, ShieldCheck, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';
import type {
  AuthUser,
  DisclosureLevel,
  OfferRecord,
  VerifiableOfferPassport,
} from '../types/offertrust';
import { StatusBadge } from './StatusBadge';

interface CandidatePortalProps {
  token: string;
  user: AuthUser;
  onAnnounce: (message: string) => void;
}

export function CandidatePortal({ token, user, onAnnounce }: CandidatePortalProps) {
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Upload form state
  const [companyName, setCompanyName] = useState('');
  const [hrEmail, setHrEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [ctcTotal, setCtcTotal] = useState('2400000');
  const [fixedPay, setFixedPay] = useState('2000000');
  const [variablePay, setVariablePay] = useState('400000');
  const [joiningDate, setJoiningDate] = useState('2027-01-15');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [forensicFeedback, setForensicFeedback] = useState<{
    offerCode: string;
    score: number;
    flags: string[];
  } | null>(null);

  // Consent Vault Drawer state
  const [drawerOffer, setDrawerOffer] = useState<OfferRecord | null>(null);
  const [consentHrEmail, setConsentHrEmail] = useState('arjun.k@zohocorp.com');
  const [disclosureLevel, setDisclosureLevel] = useState<DisclosureLevel>('BRACKET_PROOF');
  const [thresholdAmount, setThresholdAmount] = useState('1500000');
  const [expiryDays, setExpiryDays] = useState('7');
  const [consentError, setConsentError] = useState<string | null>(null);

  // Verifiable Offer Passport modal state
  const [passport, setPassport] = useState<VerifiableOfferPassport | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMyOffers(token);
      setOffers(res.offers);
      if (drawerOffer) {
        const refreshed = res.offers.find((o) => o.id === drawerOffer.id) ?? null;
        setDrawerOffer(refreshed);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load offers.');
    } finally {
      setLoading(false);
    }
  }, [token, drawerOffer]);

  useEffect(() => {
    void loadOffers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) {
      setFile(dropped);
    }
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (!companyName.trim() || !hrEmail.trim() || !roleTitle.trim()) {
      setUploadError('Company name, HR email, and role title are required.');
      return;
    }

    setSubmitting(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('companyName', companyName.trim());
      formData.append('hrEmail', hrEmail.trim());
      formData.append('roleTitle', roleTitle.trim());
      formData.append('ctcTotal', ctcTotal);
      formData.append('fixedPay', fixedPay);
      formData.append('variablePay', variablePay);
      formData.append('currency', 'INR');
      formData.append('joiningDate', joiningDate);
      if (file) {
        formData.append('document', file);
      }

      const res = await api.uploadOffer(token, formData);
      setForensicFeedback({
        offerCode: res.offer.offerCode,
        score: res.forensics.forensicScore,
        flags: res.forensics.forensicFlags,
      });
      onAnnounce(
        `Offer ${res.offer.offerCode} uploaded with forensic score ${res.forensics.forensicScore} out of 100.`,
      );
      setCompanyName('');
      setHrEmail('');
      setRoleTitle('');
      setFile(null);
      await loadOffers();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Offer upload failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(
    offerId: string,
    status: OfferRecord['candidateStatus'],
  ) {
    try {
      await api.updateOfferStatus(token, offerId, status);
      onAnnounce(`Offer status updated to ${status}.`);
      await loadOffers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update offer status.');
    }
  }

  async function handleGrantConsent(e: FormEvent) {
    e.preventDefault();
    if (!drawerOffer) return;
    if (!consentHrEmail.includes('@')) {
      setConsentError('Please provide a valid HR email address.');
      return;
    }

    const parsedThreshold = Number(thresholdAmount);
    if (disclosureLevel === 'BRACKET_PROOF' && (!parsedThreshold || parsedThreshold <= 0)) {
      setConsentError('Please enter a valid positive minimum threshold amount.');
      return;
    }

    setConsentError(null);
    const days = Math.max(1, Number(expiryDays) || 7);
    const expiresAt = new Date(Date.now() + days * 86400_000).toISOString();

    try {
      await api.grantConsent(token, {
        offerId: drawerOffer.id,
        hrEmail: consentHrEmail,
        disclosureLevel,
        ...(disclosureLevel === 'BRACKET_PROOF' ? { thresholdAmount: parsedThreshold } : {}),
        expiresAt,
      });
      onAnnounce(`Granted ${disclosureLevel} consent to ${consentHrEmail} for ${drawerOffer.offerCode}.`);
      await loadOffers();
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : 'Failed to grant consent.');
    }
  }

  async function handleOpenPassport(offerId: string) {
    try {
      const res = await api.getOfferPassport(token, offerId);
      setPassport(res);
      setCopiedLink(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Offer Passport.');
    }
  }

  async function handleCopyPassportLink() {
    if (!passport) return;
    try {
      await navigator.clipboard.writeText(passport.verificationUrl);
      setCopiedLink(true);
      onAnnounce('Verification link copied to clipboard.');
    } catch {
      onAnnounce(`Verification URL: ${passport.verificationUrl}`);
    }
  }

  async function handleRevokeConsent(consentId: string) {
    try {
      await api.revokeConsent(token, consentId);
      onAnnounce('Consent grant revoked.');
      await loadOffers();
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : 'Failed to revoke consent.');
    }
  }

  if (user.role !== 'CANDIDATE') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Sign in as a <strong>Candidate</strong> using the 1-Click Role Switcher above to upload
        offers and manage your Consent Vault.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Upload Offer Form */}
      <section
        aria-labelledby="candidate-upload-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="candidate-upload-heading" className="text-lg font-bold text-slate-900">
          Upload Offer Letter for Forensic Verification
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Submit your offer PDF and compensation breakdown to generate a SHA-256 fingerprint and
          forensic trust score.
        </p>

        <form onSubmit={handleUpload} className="mt-5 space-y-5" noValidate>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
              isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50'
            }`}
          >
            <FileUp className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
            <label
              htmlFor="offer-pdf-file"
              className="mt-2 block cursor-pointer text-sm font-semibold text-indigo-700 hover:underline"
            >
              {file ? `Selected: ${file.name}` : 'Choose a PDF / document or drag and drop here'}
            </label>
            <input
              id="offer-pdf-file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
            <p className="mt-1 text-xs text-slate-500">PDF, PNG, JPEG, or TXT up to 5 MB</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="upload-company" className="block text-xs font-semibold text-slate-700">
                Company Name
              </label>
              <input
                id="upload-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Cloud Pvt Ltd"
                aria-describedby={uploadError ? 'upload-form-error' : undefined}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="upload-hr-email" className="block text-xs font-semibold text-slate-700">
                Issuer HR Email
              </label>
              <input
                id="upload-hr-email"
                type="email"
                value={hrEmail}
                onChange={(e) => setHrEmail(e.target.value)}
                placeholder="hr@acmecloud.com"
                aria-describedby={uploadError ? 'upload-form-error' : undefined}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="upload-role" className="block text-xs font-semibold text-slate-700">
                Role Title
              </label>
              <input
                id="upload-role"
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="Senior Software Engineer"
                aria-describedby={uploadError ? 'upload-form-error' : undefined}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="upload-ctc" className="block text-xs font-semibold text-slate-700">
                Total CTC (INR)
              </label>
              <input
                id="upload-ctc"
                type="number"
                value={ctcTotal}
                onChange={(e) => setCtcTotal(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="upload-fixed" className="block text-xs font-semibold text-slate-700">
                Fixed Pay (INR)
              </label>
              <input
                id="upload-fixed"
                type="number"
                value={fixedPay}
                onChange={(e) => setFixedPay(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="upload-variable" className="block text-xs font-semibold text-slate-700">
                Variable Pay (INR)
              </label>
              <input
                id="upload-variable"
                type="number"
                value={variablePay}
                onChange={(e) => setVariablePay(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="upload-joining" className="block text-xs font-semibold text-slate-700">
                Joining Date
              </label>
              <input
                id="upload-joining"
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              />
            </div>
          </div>

          {uploadError && (
            <p id="upload-form-error" className="text-xs font-semibold text-rose-700" role="alert">
              {uploadError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            {submitting ? 'Running Forensic Analysis…' : 'Submit Offer for Verification'}
          </button>
        </form>

        {forensicFeedback && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Forensic Result for {forensicFeedback.offerCode}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  forensicFeedback.score >= 80
                    ? 'bg-emerald-100 text-emerald-800'
                    : forensicFeedback.score >= 50
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                }`}
              >
                Trust Score: {forensicFeedback.score}/100
              </span>
            </div>
            {forensicFeedback.flags.length > 0 ? (
              <ul className="mt-2 list-disc pl-5 text-xs text-rose-700">
                {forensicFeedback.flags.map((flag) => (
                  <li key={flag}>{flag}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs font-medium text-emerald-700">
                No forensic anomalies detected.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Candidate Offers List */}
      <section aria-labelledby="my-offers-heading" className="space-y-4">
        <h2 id="my-offers-heading" className="text-lg font-bold text-slate-900">
          My Offers &amp; Consent Passes
        </h2>

        {error && (
          <p className="text-sm font-semibold text-rose-700" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-slate-600">Loading your offers…</p>
        ) : offers.length === 0 ? (
          <p className="text-sm text-slate-600">No offers found for your account.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {offers.map((offer) => (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-indigo-700">
                        {offer.offerCode}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{offer.roleTitle}</h3>
                      <p className="text-sm text-slate-600">{offer.companyName}</p>
                    </div>
                    <StatusBadge status={offer.verificationStatus} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="text-slate-500">Total CTC</span>
                      <p className="font-semibold text-slate-900">
                        {offer.currency} {offer.ctcTotal.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Forensic Score</span>
                      <p className="font-semibold text-slate-900">{offer.forensicScore}/100</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`status-${offer.id}`}
                      className="text-xs font-semibold text-slate-700"
                    >
                      Lifecycle:
                    </label>
                    <select
                      id={`status-${offer.id}`}
                      value={offer.candidateStatus}
                      onChange={(e) =>
                        void handleStatusChange(
                          offer.id,
                          e.target.value as OfferRecord['candidateStatus'],
                        )
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <option value="OFFERED">OFFERED</option>
                      <option value="ACCEPTED">ACCEPTED</option>
                      <option value="DECLINED">DECLINED</option>
                      <option value="WITHDRAWN">WITHDRAWN</option>
                      <option value="JOINED">JOINED</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {offer.verificationStatus === 'VERIFIED' && (
                      <button
                        type="button"
                        onClick={() => void handleOpenPassport(offer.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        Offer Passport
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDrawerOffer(offer)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      Consent Vault ({offer.consentGrants?.filter((g) => !g.revoked).length ?? 0})
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Consent Vault Drawer */}
      {drawerOffer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm">
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="consent-drawer-title"
            className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white p-6 shadow-2xl"
          >
            <div className="space-y-6">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <h3 id="consent-drawer-title" className="text-lg font-bold text-slate-900">
                    Consent Vault — {drawerOffer.offerCode}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Control which HR teams can view your compensation breakdown.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOffer(null)}
                  aria-label="Close Consent Vault drawer"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleGrantConsent} className="space-y-4 rounded-xl bg-slate-50 p-4">
                <div>
                  <label
                    htmlFor="consent-hr-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Target HR Email
                  </label>
                  <input
                    id="consent-hr-email"
                    type="email"
                    value={consentHrEmail}
                    onChange={(e) => setConsentHrEmail(e.target.value)}
                    aria-describedby={consentError ? 'consent-drawer-error' : undefined}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="consent-disclosure-tier"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Selective Disclosure Tier
                  </label>
                  <select
                    id="consent-disclosure-tier"
                    value={disclosureLevel}
                    onChange={(e) => setDisclosureLevel(e.target.value as DisclosureLevel)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    <option value="EXISTENCE_ONLY">Existence Only (Company &amp; Salary Redacted)</option>
                    <option value="BRACKET_PROOF">Salary Bracket Proof (Prove CTC ≥ ₹X)</option>
                    <option value="FULL_BREAKDOWN">Full CTC Breakdown (Company &amp; Exact Pay)</option>
                  </select>
                </div>

                {disclosureLevel === 'BRACKET_PROOF' && (
                  <div>
                    <label
                      htmlFor="consent-threshold"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Minimum Threshold to Prove (INR)
                    </label>
                    <input
                      id="consent-threshold"
                      type="number"
                      min={1}
                      value={thresholdAmount}
                      onChange={(e) => setThresholdAmount(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="consent-expiry-days"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Expires In (Days)
                  </label>
                  <input
                    id="consent-expiry-days"
                    type="number"
                    min={1}
                    max={90}
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  />
                </div>
                {consentError && (
                  <p id="consent-drawer-error" className="text-xs font-semibold text-rose-700" role="alert">
                    {consentError}
                  </p>
                )}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Grant Time-Bound Pass
                </button>
              </form>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active &amp; Past Passes
                </h4>
                {!drawerOffer.consentGrants || drawerOffer.consentGrants.length === 0 ? (
                  <p className="text-xs text-slate-600">No consent passes issued yet.</p>
                ) : (
                  drawerOffer.consentGrants.map((grant) => (
                    <div
                      key={grant.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{grant.hrEmail}</p>
                        <p className="text-slate-600">
                          {grant.disclosureLevel === 'BRACKET_PROOF' && grant.thresholdAmount
                            ? `Bracket ≥ ₹${grant.thresholdAmount.toLocaleString()}`
                            : grant.disclosureLevel.replace(/_/g, ' ')}{' '}
                          • Expires {new Date(grant.expiresAt).toLocaleDateString()}
                        </p>
                      </div>
                      {grant.revoked ? (
                        <span className="rounded bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                          Revoked
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleRevokeConsent(grant.id)}
                          aria-label={`Revoke consent pass for ${grant.hrEmail}`}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Verifiable Offer Passport Modal */}
      {passport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="passport-modal-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <Award className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                <div>
                  <h3 id="passport-modal-title" className="text-lg font-bold text-slate-900">
                    Verifiable Offer Passport
                  </h3>
                  <p className="text-xs text-slate-600">
                    W3C-Aligned Cryptographic Offer Credential
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPassport(null)}
                aria-label="Close Offer Passport modal"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center gap-4 rounded-xl bg-slate-900 p-5 text-white sm:flex-row">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-white p-2 text-slate-900">
                <QrCode className="h-16 w-16" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                <span className="inline-flex rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">
                  VERIFIED CREDENTIAL
                </span>
                <p className="text-sm font-bold text-white">
                  {passport.verifiableCredential.credentialSubject.companyName} —{' '}
                  {passport.verifiableCredential.credentialSubject.roleTitle}
                </p>
                <p className="font-mono text-slate-300">
                  Code: {passport.verifiableCredential.credentialSubject.offerCode} • Score:{' '}
                  {passport.verifiableCredential.credentialSubject.forensicScore}/100
                </p>
                <p className="truncate font-mono text-[11px] text-indigo-300">
                  HMAC-SHA256: {passport.cryptographicSignature.slice(0, 28)}…
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="truncate font-mono text-xs text-slate-500 max-w-[260px]">
                {passport.verificationUrl}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyPassportLink()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Verification Link
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
