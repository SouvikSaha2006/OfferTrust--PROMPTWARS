interface StatusBadgeProps {
  status: string;
}

const BADGE_STYLES: Record<string, string> = {
  VERIFIED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  VERIFIED_AUTHENTIC: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  JOINED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  DISMISSED: 'bg-slate-100 text-slate-700 border-slate-300',
  PENDING_VERIFICATION: 'bg-amber-50 text-amber-800 border-amber-200',
  PENDING_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  UNDER_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  OFFERED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  FLAGGED_OR_REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  VERIFIED_FRAUD: 'bg-rose-50 text-rose-800 border-rose-200',
  DECLINED: 'bg-slate-100 text-slate-700 border-slate-300',
  WITHDRAWN: 'bg-rose-50 text-rose-800 border-rose-200',
  EXPIRED: 'bg-slate-100 text-slate-700 border-slate-300',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = BADGE_STYLES[status] ?? 'bg-slate-100 text-slate-800 border-slate-300';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
