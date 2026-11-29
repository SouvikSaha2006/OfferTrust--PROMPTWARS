import { BADGE_STYLES } from '../constants/offerTrust';

interface StatusBadgeProps {
  status: string;
}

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
