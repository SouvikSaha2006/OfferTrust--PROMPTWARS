import type {
  FraudCategory,
  OfferLifecycleStatus,
  PortalTabId,
  TargetEntityType,
} from '../types';

export const API_TIMEOUT_MS = 15_000;
export const DEFAULT_CURRENCY = 'INR';
export const DEFAULT_DEMO_PASSWORD = 'OfferTrust@2026';
export const SAMPLE_OFFER_CODE = 'OT-2026-8841';

export const OFFER_LIFECYCLE_STATUSES: readonly OfferLifecycleStatus[] = [
  'OFFERED',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN',
  'JOINED',
];

export const FRAUD_CATEGORIES: readonly FraudCategory[] = [
  'FAKE_LETTER',
  'SALARY_INFLATION',
  'IMPERSONATION',
  'OFFER_SHOPPING_FRAUD',
];

export const TARGET_ENTITY_TYPES: readonly TargetEntityType[] = ['COMPANY', 'HR', 'CANDIDATE'];

export const BADGE_STYLES: Record<string, string> = {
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

export const DEMO_PERSONAS = [
  {
    label: 'Candidate',
    displayName: 'Rohan Sharma',
    subtitle: 'View offers, upload PDF, manage consent passes',
    email: 'rohan.sharma@gmail.com',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  {
    label: 'Verified HR',
    displayName: 'Priya Nair @ Razorpay',
    subtitle: 'Issue official offers, verify pending letters, run candidate check',
    email: 'priya.nair@razorpay.com',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    label: 'Placement Admin',
    displayName: 'Siddharth Menon',
    subtitle: 'Adjudicate fraud reports, manage blacklist & appeals, view audit trail',
    email: 'admin@offertrust.io',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
] as const;

export const PORTAL_TAB_META: ReadonlyArray<{ id: PortalTabId; label: string }> = [
  { id: 'candidate', label: 'Candidate Portal' },
  { id: 'hr', label: 'HR & Company Portal' },
  { id: 'audit', label: 'Verification & Audit Ledger' },
  { id: 'transparency', label: 'Transparency & CTC' },
  { id: 'fraud', label: 'Blacklist & Fraud' },
];
