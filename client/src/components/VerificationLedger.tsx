import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Fingerprint, Link2, Search } from 'lucide-react';
import { api } from '../services/api';
import type { AuditLogEntry, OfferRecord } from '../types';
import { StatusBadge } from './StatusBadge';

export function VerificationLedger() {
  const [search, setSearch] = useState('');
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLedger = useCallback(async (query?: string) => {
    setLoading(true);
    try {
      const res = await api.getAuditLedger(query);
      setOffers(res.offers);
      setAuditLogs(res.auditLogs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger]);

  const handleSearch = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      void loadLedger(search);
    },
    [loadLedger, search],
  );

  const parsedOffers = useMemo(
    () =>
      offers.map((offer) => {
        let flags: string[] = [];
        try {
          flags = offer.forensicFlags ? (JSON.parse(offer.forensicFlags) as string[]) : [];
        } catch {
          flags = [];
        }
        return { ...offer, parsedFlags: flags };
      }),
    [offers],
  );

  return (
    <div className="space-y-8">
      <section
        aria-labelledby="audit-registry-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="audit-registry-heading" className="text-lg font-bold text-slate-900">
              Offer Verification Registry
            </h2>
            <p className="text-sm text-slate-600">
              Searchable cryptographic fingerprints (SHA-256) and forensic anomaly flags.
            </p>
          </div>
          <form onSubmit={handleSearch} className="flex gap-2">
            <label htmlFor="ledger-search" className="sr-only">
              Search offers by code, company, or role
            </label>
            <input
              id="ledger-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, company, role…"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            />
            <button
              type="submit"
              aria-label="Search verification registry"
              aria-busy={loading}
              className="rounded-lg bg-slate-900 px-3 py-2 text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600" role="status">
            Loading verification registry…
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Offer Code</th>
                  <th className="py-2 pr-4">Company &amp; Role</th>
                  <th className="py-2 pr-4">SHA-256 Fingerprint</th>
                  <th className="py-2 pr-4">Forensic Score</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedOffers.map((offer) => (
                  <tr key={offer.id}>
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-indigo-700">
                      {offer.offerCode}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{offer.companyName}</p>
                      <p className="text-xs text-slate-600">{offer.roleTitle}</p>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Fingerprint className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {offer.documentSha256.slice(0, 20)}…
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-mono text-xs font-semibold">
                        {offer.forensicScore}/100
                      </span>
                      {offer.parsedFlags.length > 0 && (
                        <p className="mt-0.5 text-xs text-rose-700">
                          {offer.parsedFlags.join(', ')}
                        </p>
                      )}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={offer.verificationStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section
        aria-labelledby="audit-chain-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="audit-chain-heading" className="text-lg font-bold text-slate-900">
          Tamper-Evident Audit Chain Timeline
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Every state change is cryptographically linked to the preceding record&apos;s SHA-256
          chain hash.
        </p>

        <ol className="mt-5 space-y-4 border-l-2 border-indigo-200 pl-5">
          {auditLogs.map((log) => (
            <li key={log.id} className="relative">
              <span
                className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-indigo-600"
                aria-hidden="true"
              />
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <time dateTime={log.createdAt} className="text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="mt-1 text-slate-700">{log.details}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>Actor: {log.actorEmail}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-indigo-700">
                    <Link2 className="h-3 w-3" aria-hidden="true" />
                    {log.chainHash.slice(0, 24)}…
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
