import { useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { api } from '../services/api';
import type { BenchmarkEntry } from '../types';

export function TransparencyDashboard() {
  const [benchmarks, setBenchmarks] = useState<BenchmarkEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getBenchmarks()
      .then((res) => setBenchmarks(res.benchmarks))
      .finally(() => setLoading(false));
  }, []);

  const computedBenchmarks = useMemo(
    () =>
      benchmarks.map((item) => {
        const totalAvg = item.avgFixedPay + item.avgVariablePay || 1;
        const fixedPct = Math.round((item.avgFixedPay / totalAvg) * 100);
        return {
          ...item,
          fixedPct,
          varPct: 100 - fixedPct,
        };
      }),
    [benchmarks],
  );

  return (
    <section aria-labelledby="transparency-heading" className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          <h2 id="transparency-heading" className="text-lg font-bold text-slate-900">
            Verified Compensation Benchmarks (Zero Candidate PII)
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Aggregated strictly from cryptographically VERIFIED offers. Visualizes Fixed vs. Variable
          compensation mix per company and role.
        </p>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600" role="status">
            Loading benchmarks…
          </p>
        ) : computedBenchmarks.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">No verified benchmark data available yet.</p>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {computedBenchmarks.map((item) => (
              <article
                key={`${item.companyName}-${item.roleTitle}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                      {item.companyName}
                    </p>
                    <h3 className="text-base font-bold text-slate-900">{item.roleTitle}</h3>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    n = {item.sampleSize} verified
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <span className="text-slate-500">Min CTC</span>
                    <p className="font-bold text-slate-900">
                      {item.currency} {(item.minCtc / 100000).toFixed(1)}L
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <span className="text-slate-500">Median CTC</span>
                    <p className="font-bold text-emerald-700">
                      {item.currency} {(item.medianCtc / 100000).toFixed(1)}L
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <span className="text-slate-500">Max CTC</span>
                    <p className="font-bold text-slate-900">
                      {item.currency} {(item.maxCtc / 100000).toFixed(1)}L
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Fixed Pay ({item.fixedPct}%)</span>
                    <span>Variable Pay ({item.varPct}%)</span>
                  </div>
                  <div
                    className="mt-1.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-200"
                    role="img"
                    aria-label={`Compensation split: ${item.fixedPct}% fixed pay and ${item.varPct}% variable pay`}
                  >
                    <div
                      className="bg-emerald-600 transition-all"
                      style={{ width: `${item.fixedPct}%` }}
                    />
                    <div
                      className="bg-amber-500 transition-all"
                      style={{ width: `${item.varPct}%` }}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
