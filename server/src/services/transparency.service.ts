import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';

export interface BenchmarkEntry {
  companyName: string;
  roleTitle: string;
  currency: string;
  sampleSize: number;
  minCtc: number;
  medianCtc: number;
  avgCtc: number;
  avgFixedPay: number;
  avgVariablePay: number;
  maxCtc: number;
}

function computeMedian(sortedValues: number[]): number {
  const len = sortedValues.length;
  if (len === 0) return 0;
  const mid = Math.floor(len / 2);
  if (len % 2 === 1) {
    return sortedValues[mid] ?? 0;
  }
  const left = sortedValues[mid - 1] ?? 0;
  const right = sortedValues[mid] ?? 0;
  return (left + right) / 2;
}

export async function getCompensationBenchmarks(filters?: {
  companyName?: string;
  roleTitle?: string;
}): Promise<BenchmarkEntry[]> {
  const verifiedOffers = await prisma.offer.findMany({
    where: {
      verificationStatus: 'VERIFIED',
      ...(filters?.companyName ? { companyName: filters.companyName } : {}),
      ...(filters?.roleTitle ? { roleTitle: filters.roleTitle } : {}),
    },
    select: {
      companyName: true,
      roleTitle: true,
      currency: true,
      ctcTotal: true,
      fixedPay: true,
      variablePay: true,
    },
  });

  const groups = new Map<
    string,
    {
      companyName: string;
      roleTitle: string;
      currency: string;
      values: number[];
      fixedValues: number[];
      variableValues: number[];
    }
  >();

  for (const offer of verifiedOffers) {
    const key = `${offer.companyName}::${offer.roleTitle}::${offer.currency}`;
    const existing = groups.get(key);
    if (existing) {
      existing.values.push(offer.ctcTotal);
      existing.fixedValues.push(offer.fixedPay);
      existing.variableValues.push(offer.variablePay);
    } else {
      groups.set(key, {
        companyName: offer.companyName,
        roleTitle: offer.roleTitle,
        currency: offer.currency,
        values: [offer.ctcTotal],
        fixedValues: [offer.fixedPay],
        variableValues: [offer.variablePay],
      });
    }
  }

  const benchmarks: BenchmarkEntry[] = [];
  for (const group of groups.values()) {
    const sorted = [...group.values].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, val) => acc + val, 0);
    const fixedSum = group.fixedValues.reduce((acc, val) => acc + val, 0);
    const varSum = group.variableValues.reduce((acc, val) => acc + val, 0);
    benchmarks.push({
      companyName: group.companyName,
      roleTitle: group.roleTitle,
      currency: group.currency,
      sampleSize: sorted.length,
      minCtc: sorted[0] ?? 0,
      medianCtc: computeMedian(sorted),
      avgCtc: Math.round((sum / sorted.length) * 100) / 100,
      avgFixedPay: Math.round((fixedSum / sorted.length) * 100) / 100,
      avgVariablePay: Math.round((varSum / sorted.length) * 100) / 100,
      maxCtc: sorted[sorted.length - 1] ?? 0,
    });
  }

  return benchmarks.sort((a, b) => b.sampleSize - a.sampleSize);
}

export interface PublicOfferVerification {
  offerCode: string;
  authenticityBadge: 'VERIFIED_AUTHENTIC' | 'PENDING_REVIEW' | 'FLAGGED_OR_REJECTED' | 'EXPIRED';
  verificationStatus: string;
  companyName: string;
  roleTitle: string;
  issuerVerified: boolean;
  forensicScore: number;
  documentSha256: string;
  auditChainHash: string | null;
  issuedAt: Date;
}

export async function verifyOfferPublicly(offerCode: string): Promise<PublicOfferVerification> {
  const offer = await prisma.offer.findUnique({
    where: { offerCode: offerCode.trim().toUpperCase() },
    select: {
      id: true,
      offerCode: true,
      companyName: true,
      hrEmail: true,
      roleTitle: true,
      verificationStatus: true,
      forensicScore: true,
      documentSha256: true,
      createdAt: true,
    },
  });

  if (!offer) {
    throw new AppError(`Offer ${offerCode} not found`, 404, 'OFFER_NOT_FOUND');
  }

  const [hrUser, latestAudit] = await Promise.all([
    prisma.user.findUnique({
      where: { email: offer.hrEmail },
      select: { isVerifiedOrg: true },
    }),
    prisma.auditLog.findFirst({
      where: { entityType: 'OFFER', entityId: offer.id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { chainHash: true },
    }),
  ]);

  let authenticityBadge: PublicOfferVerification['authenticityBadge'] = 'PENDING_REVIEW';
  if (offer.verificationStatus === 'VERIFIED') {
    authenticityBadge = 'VERIFIED_AUTHENTIC';
  } else if (offer.verificationStatus === 'REJECTED') {
    authenticityBadge = 'FLAGGED_OR_REJECTED';
  } else if (offer.verificationStatus === 'EXPIRED') {
    authenticityBadge = 'EXPIRED';
  }

  return {
    offerCode: offer.offerCode,
    authenticityBadge,
    verificationStatus: offer.verificationStatus,
    companyName: offer.companyName,
    roleTitle: offer.roleTitle,
    issuerVerified: hrUser?.isVerifiedOrg ?? false,
    forensicScore: offer.forensicScore,
    documentSha256: offer.documentSha256,
    auditChainHash: latestAudit?.chainHash ?? null,
    issuedAt: offer.createdAt,
  };
}

export async function getVerificationAndAuditLedger(search?: string) {
  const query = search?.trim();
  const [offers, auditLogs] = await Promise.all([
    prisma.offer.findMany({
      where: query
        ? {
            OR: [
              { offerCode: { contains: query } },
              { companyName: { contains: query } },
              { roleTitle: { contains: query } },
            ],
          }
        : undefined,
      select: {
        id: true,
        offerCode: true,
        companyName: true,
        roleTitle: true,
        verificationStatus: true,
        candidateStatus: true,
        documentSha256: true,
        forensicScore: true,
        forensicFlags: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.auditLog.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 30,
    }),
  ]);

  return { offers, auditLogs };
}
