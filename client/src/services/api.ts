import { API_TIMEOUT_MS } from '../constants/offerTrust';
import type {
  AuditLogEntry,
  AuthUser,
  BenchmarkEntry,
  BlacklistEntryRecord,
  ConsentGrant,
  DisclosureLevel,
  FraudReportRecord,
  HrCandidateOfferView,
  OfferLifecycleStatus,
  OfferRecord,
  PublicVerificationResult,
  VerifiableOfferPassport,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
  timeoutMs = API_TIMEOUT_MS,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  const normalizedPath = path.startsWith('/api') ? path.slice(4) : path;

  try {
    const res = await fetch(`${API_BASE_URL}${normalizedPath}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: { message?: string; code?: string };
    };

    if (!res.ok) {
      throw new ApiError(
        data.error?.message ?? `Request failed with status ${res.status}`,
        res.status,
        data.error?.code,
      );
    }

    return data as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408, 'REQUEST_TIMEOUT');
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export const api = {
  login: (email: string, password: string) =>
    requestJson<{ user: AuthUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'CANDIDATE' | 'HR';
    companyName?: string;
  }) =>
    requestJson<{ user: AuthUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  publicVerify: (offerCode: string) =>
    requestJson<PublicVerificationResult>(
      `/api/public/verify/${encodeURIComponent(offerCode.trim())}`,
    ),

  getMyOffers: (token: string, page = 1, limit = 20) =>
    requestJson<{ offers: OfferRecord[] }>(
      `/api/offers/my?page=${page}&limit=${limit}`,
      {},
      token,
    ),

  getOfferPassport: (token: string, offerId: string) =>
    requestJson<VerifiableOfferPassport>(`/api/offers/${offerId}/passport`, {}, token),

  uploadOffer: (token: string, formData: FormData) =>
    requestJson<{
      offer: OfferRecord;
      forensics: {
        documentSha256: string;
        forensicScore: number;
        forensicFlags: string[];
        nearDuplicateWarning: boolean;
      };
    }>(
      '/api/offers/upload',
      {
        method: 'POST',
        body: formData,
      },
      token,
    ),

  issueOffer: (
    token: string,
    payload: {
      candidateEmail: string;
      roleTitle: string;
      ctcTotal: number;
      fixedPay: number;
      variablePay: number;
      currency: string;
      joiningDate: string;
    },
  ) =>
    requestJson<{ offer: OfferRecord }>(
      '/api/offers/issue',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ),

  verifyOffer: (
    token: string,
    offerId: string,
    decision: 'VERIFIED' | 'REJECTED',
    reason?: string,
  ) =>
    requestJson<{ offer: OfferRecord }>(
      `/api/offers/${offerId}/verify`,
      {
        method: 'PATCH',
        body: JSON.stringify({ decision, reason }),
      },
      token,
    ),

  updateOfferStatus: (token: string, offerId: string, status: OfferLifecycleStatus) =>
    requestJson<{ offer: OfferRecord }>(
      `/api/offers/${offerId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      token,
    ),

  grantConsent: (
    token: string,
    payload: {
      offerId: string;
      hrEmail: string;
      disclosureLevel: DisclosureLevel;
      thresholdAmount?: number;
      expiresAt: string;
    },
  ) =>
    requestJson<{ consentGrant: ConsentGrant }>(
      '/api/consent/grant',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    ),

  revokeConsent: (token: string, consentId: string) =>
    requestJson<{ consentGrant: ConsentGrant }>(
      `/api/consent/${consentId}`,
      {
        method: 'DELETE',
      },
      token,
    ),

  hrCandidateCheck: (token: string, candidateEmail: string) =>
    requestJson<{ candidateEmail: string; offers: HrCandidateOfferView[] }>(
      `/api/hr/candidate-check?email=${encodeURIComponent(candidateEmail.trim())}`,
      {},
      token,
    ),

  getBenchmarks: () =>
    requestJson<{ benchmarks: BenchmarkEntry[] }>('/api/transparency/benchmarks'),

  getAuditLedger: (search?: string, page = 1, limit = 20) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search?.trim()) {
      params.set('search', search.trim());
    }
    return requestJson<{ offers: OfferRecord[]; auditLogs: AuditLogEntry[] }>(
      `/api/transparency/ledger?${params.toString()}`,
    );
  },

  getBlacklist: (page = 1, limit = 20) =>
    requestJson<{ entries: BlacklistEntryRecord[] }>(
      `/api/blacklist?page=${page}&limit=${limit}`,
    ),

  getFraudReports: (token: string, page = 1, limit = 20) =>
    requestJson<{ reports: FraudReportRecord[] }>(
      `/api/fraud/reports?page=${page}&limit=${limit}`,
      {},
      token,
    ),

  submitFraudReport: (token: string, formData: FormData) =>
    requestJson<{ fraudReport: FraudReportRecord }>(
      '/api/fraud/report',
      {
        method: 'POST',
        body: formData,
      },
      token,
    ),

  adjudicateFraud: (
    token: string,
    reportId: string,
    payload: {
      decision: 'VERIFIED_FRAUD' | 'DISMISSED';
      adminDecisionReason: string;
      entityName?: string;
    },
  ) =>
    requestJson<{ report: FraudReportRecord; blacklistEntry: BlacklistEntryRecord | null }>(
      `/api/fraud/${reportId}/adjudicate`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token,
    ),

  appealBlacklist: (token: string, blacklistId: string, appealText: string) =>
    requestJson<{ blacklistId: string; appealStatus: string }>(
      `/api/blacklist/${blacklistId}/appeal`,
      {
        method: 'POST',
        body: JSON.stringify({ appealText }),
      },
      token,
    ),
};
