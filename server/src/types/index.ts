export type UserRole = 'CANDIDATE' | 'HR' | 'ADMIN';

export type VerificationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
export type CandidateStatus = 'OFFERED' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'JOINED';
export type DisclosureLevel = 'EXISTENCE_ONLY' | 'BRACKET_PROOF' | 'FULL_BREAKDOWN';

export type TargetType = 'CANDIDATE' | 'HR' | 'COMPANY';
export type FraudCategory =
  | 'FAKE_LETTER'
  | 'SALARY_INFLATION'
  | 'IMPERSONATION'
  | 'OFFER_SHOPPING_FRAUD';

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface NormalizedPagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

export const MAX_PAGE_LIMIT = 50;
export const DEFAULT_PAGE_LIMIT = 20;

export function normalizePagination(query?: {
  page?: unknown;
  limit?: unknown;
}): NormalizedPagination {
  const rawPage = Number(query?.page);
  const rawLimit = Number(query?.limit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), MAX_PAGE_LIMIT)
      : DEFAULT_PAGE_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}
