import { useRef } from 'react';
import { Award, Check, Copy, QrCode, X } from 'lucide-react';
import type { VerifiableOfferPassport } from '../types';
import { useModalA11y } from '../utils/useModalA11y';

interface PassportModalProps {
  passport: VerifiableOfferPassport | null;
  copiedLink: boolean;
  onCopyLink: () => void;
  onClose: () => void;
}

export function PassportModal({
  passport,
  copiedLink,
  onCopyLink,
  onClose,
}: PassportModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  useModalA11y(passport !== null, modalRef, onClose);

  if (!passport) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div
        ref={modalRef}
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
            onClick={onClose}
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
          <span className="max-w-[260px] truncate font-mono text-xs text-slate-500">
            {passport.verificationUrl}
          </span>
          <button
            type="button"
            onClick={onCopyLink}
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
  );
}
