import crypto from 'node:crypto';
import type { ConsentGrant, Offer } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import type { UserRole } from '../utils/jwt.js';

export type DisclosureLevel = 'EXISTENCE_ONLY' | 'BRACKET_PROOF' | 'FULL_BREAKDOWN';

export interface SelectiveDisclosureOfferView {
  id: string;
  offerCode: string;
  verifiedOfferExists: boolean;
  companyName: string;
  roleTitle: string;
  currency: string;
  joiningDate: Date;
  verificationStatus: string;
  candidateStatus: string;
  forensicScore: number;
  disclosureLevel: DisclosureLevel;
  compensationRedacted: boolean;
  thresholdVerified?: boolean;
  provenMinimumCtc?: number | null;
  ctcTotal?: number;
  fixedPay?: number;
  variablePay?: number;
  cryptographicProofHash: string;
}

function getSigningKey(): string {
  return process.env.JWT_SECRET || 'offertrust-signing-key';
}

export function signOfferPayload(payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(payload);
  return crypto.createHmac('sha256', getSigningKey()).update(canonical).digest('hex');
}

export function verifyOfferSignature(payload: Record<string, unknown>, signature: string): boolean {
  const expected = signOfferPayload(payload);
  const expectedBuf = Buffer.from(expected, 'hex');
  const actualBuf = Buffer.from(signature, 'hex');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function buildSelectiveDisclosureOffer(
  offer: Offer,
  grant: ConsentGrant | undefined,
  requestingHrEmail: string,
): SelectiveDisclosureOfferView {
  let effectiveLevel: DisclosureLevel = 'EXISTENCE_ONLY';

  if (grant) {
    if (
      grant.disclosureLevel === 'BRACKET_PROOF' ||
      grant.disclosureLevel === 'FULL_BREAKDOWN' ||
      grant.disclosureLevel === 'EXISTENCE_ONLY'
    ) {
      effectiveLevel = grant.disclosureLevel;
    } else if (grant.canViewCompensation) {
      effectiveLevel = 'FULL_BREAKDOWN';
    }
  } else if (offer.shareCompensationDefault) {
    effectiveLevel = 'FULL_BREAKDOWN';
  }

  const base = {
    id: offer.id,
    offerCode: offer.offerCode,
    verifiedOfferExists: offer.verificationStatus === 'VERIFIED',
    roleTitle: offer.roleTitle,
    currency: offer.currency,
    joiningDate: offer.joiningDate,
    verificationStatus: offer.verificationStatus,
    candidateStatus: offer.candidateStatus,
    forensicScore: offer.forensicScore,
    disclosureLevel: effectiveLevel,
  };

  if (effectiveLevel === 'FULL_BREAKDOWN') {
    const cryptographicProofHash = signOfferPayload({
      offerCode: offer.offerCode,
      disclosureLevel: effectiveLevel,
      ctcTotal: offer.ctcTotal,
      documentSha256: offer.documentSha256,
      hrEmail: requestingHrEmail,
    });

    return {
      ...base,
      companyName: offer.companyName,
      compensationRedacted: false,
      ctcTotal: offer.ctcTotal,
      fixedPay: offer.fixedPay,
      variablePay: offer.variablePay,
      cryptographicProofHash,
    };
  }

  if (effectiveLevel === 'BRACKET_PROOF') {
    const threshold = grant?.thresholdAmount ?? 0;
    const thresholdVerified = offer.ctcTotal >= threshold;
    const provenMinimumCtc = thresholdVerified ? threshold : null;

    const cryptographicProofHash = signOfferPayload({
      offerCode: offer.offerCode,
      disclosureLevel: effectiveLevel,
      thresholdVerified,
      provenMinimumCtc,
      documentSha256: offer.documentSha256,
      hrEmail: requestingHrEmail,
    });

    return {
      ...base,
      companyName: '[REDACTED]',
      compensationRedacted: true,
      thresholdVerified,
      provenMinimumCtc,
      cryptographicProofHash,
    };
  }

  const cryptographicProofHash = signOfferPayload({
    offerCode: offer.offerCode,
    disclosureLevel: 'EXISTENCE_ONLY',
    verifiedOfferExists: base.verifiedOfferExists,
    documentSha256: offer.documentSha256,
    hrEmail: requestingHrEmail,
  });

  return {
    ...base,
    companyName: '[REDACTED]',
    compensationRedacted: true,
    cryptographicProofHash,
  };
}

export interface VerifiableOfferPassport {
  verifiableCredential: {
    '@context': string[];
    type: string[];
    issuer: string;
    issuanceDate: string;
    credentialSubject: {
      offerCode: string;
      companyName: string;
      roleTitle: string;
      verificationStatus: string;
      forensicScore: number;
      documentSha256: string;
    };
  };
  verificationUrl: string;
  cryptographicSignature: string;
}

export async function getSignedOfferPassport(params: {
  offerId: string;
  actorUserId: string;
  actorRole: UserRole;
}): Promise<VerifiableOfferPassport> {
  const offer = await prisma.offer.findUnique({
    where: { id: params.offerId },
  });

  if (!offer) {
    throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
  }

  if (params.actorRole === 'CANDIDATE' && offer.candidateId !== params.actorUserId) {
    throw new AppError('You can only access passports for your own offers', 403, 'FORBIDDEN');
  }

  const credentialSubject = {
    offerCode: offer.offerCode,
    companyName: offer.companyName,
    roleTitle: offer.roleTitle,
    verificationStatus: offer.verificationStatus,
    forensicScore: offer.forensicScore,
    documentSha256: offer.documentSha256,
  };

  const cryptographicSignature = signOfferPayload(credentialSubject);
  const clientBase = env.CLIENT_URL.split(',')[0]?.trim() || 'http://localhost:5173';

  return {
    verifiableCredential: {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      type: ['VerifiableCredential', 'OfferTrustOfferPassport'],
      issuer: 'did:web:offertrust.io',
      issuanceDate: offer.createdAt.toISOString(),
      credentialSubject,
    },
    verificationUrl: `${clientBase}/?verify=${encodeURIComponent(offer.offerCode)}`,
    cryptographicSignature,
  };
}
