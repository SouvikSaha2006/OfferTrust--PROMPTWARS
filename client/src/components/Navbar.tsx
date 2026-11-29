import { LogOut, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../types';

interface NavbarProps {
  user: AuthUser | null;
  onLogout: () => void;
}

export function Navbar({ user, onLogout }: NavbarProps) {
  return (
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
                onClick={onLogout}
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
  );
}
