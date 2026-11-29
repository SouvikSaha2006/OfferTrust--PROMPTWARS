import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import { recordAuditLog } from './audit.service.js';
import {
  buildSelectiveDisclosureOffer,
  type DisclosureLevel,
  type SelectiveDisclosureOfferView,
} from './disclosure.service.js';

export interface GrantConsentInput {
  offerId: string;
  candidateId: string;
  candidateEmail: string;
  hrEmail: string;
  canViewCompensation?: boolean;
  disclosureLevel?: DisclosureLevel;
  thresholdAmount?: number;
  expiresAt: Date;
}

export async function grantConsent(input: GrantConsentInput) {
  const offer = await prisma.offer.findUnique({
    where: { id: input.offerId },
    select: { id: true, offerCode: true, candidateId: true },
  });

  if (!offer) {
    throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
  }

  if (offer.candidateId !== input.candidateId) {
    throw new AppError('You can only grant consent for your own offers', 403, 'FORBIDDEN');
  }

  if (input.expiresAt <= new Date()) {
    throw new AppError('Consent expiration must be in the future', 400, 'INVALID_EXPIRY');
  }

  const effectiveLevel: DisclosureLevel =
    input.disclosureLevel ?? (input.canViewCompensation ? 'FULL_BREAKDOWN' : 'EXISTENCE_ONLY');

  if (effectiveLevel === 'BRACKET_PROOF' && (!input.thresholdAmount || input.thresholdAmount <= 0)) {
    throw new AppError(
      'A positive thresholdAmount is required for BRACKET_PROOF disclosure',
      400,
      'MISSING_THRESHOLD_AMOUNT',
    );
  }

  const canViewComp = effectiveLevel === 'FULL_BREAKDOWN';
  const normalizedHrEmail = input.hrEmail.trim().toLowerCase();

  return prisma.$transaction(async (tx) => {
    const grant = await tx.consentGrant.create({
      data: {
        offerId: offer.id,
        candidateId: input.candidateId,
        hrEmail: normalizedHrEmail,
        canViewCompensation: canViewComp,
        disclosureLevel: effectiveLevel,
        thresholdAmount: effectiveLevel === 'BRACKET_PROOF' ? input.thresholdAmount! : null,
        expiresAt: input.expiresAt,
        revoked: false,
      },
    });

    await recordAuditLog(
      {
        actorEmail: input.candidateEmail,
        action: 'CONSENT_GRANTED',
        entityType: 'CONSENT_GRANT',
        entityId: grant.id,
        details: `Granted ${effectiveLevel} consent on ${offer.offerCode} to ${normalizedHrEmail}`,
      },
      tx,
    );

    return grant;
  });
}

export async function revokeConsent(params: {
  consentId: string;
  candidateId: string;
  candidateEmail: string;
}) {
  const grant = await prisma.consentGrant.findUnique({
    where: { id: params.consentId },
  });

  if (!grant) {
    throw new AppError('Consent grant not found', 404, 'CONSENT_NOT_FOUND');
  }

  if (grant.candidateId !== params.candidateId) {
    throw new AppError('You can only revoke your own consent grants', 403, 'FORBIDDEN');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.consentGrant.update({
      where: { id: grant.id },
      data: { revoked: true },
    });

    await recordAuditLog(
      {
        actorEmail: params.candidateEmail,
        action: 'CONSENT_REVOKED',
        entityType: 'CONSENT_GRANT',
        entityId: updated.id,
        details: `Revoked consent grant ${updated.id} for HR ${updated.hrEmail}`,
      },
      tx,
    );

    return updated;
  });
}

export async function checkCandidateOffersForHr(params: {
  candidateEmail: string;
  requestingHrEmail: string;
}): Promise<{ candidateEmail: string; offers: SelectiveDisclosureOfferView[] }> {
  const normalizedCandidateEmail = params.candidateEmail.trim().toLowerCase();
  const normalizedHrEmail = params.requestingHrEmail.trim().toLowerCase();
  const now = new Date();

  const offers = await prisma.offer.findMany({
    where: {
      candidateEmail: normalizedCandidateEmail,
      verificationStatus: 'VERIFIED',
      candidateStatus: { in: ['OFFERED', 'ACCEPTED', 'JOINED'] },
    },
    include: {
      consentGrants: {
        where: {
          hrEmail: normalizedHrEmail,
          revoked: false,
          expiresAt: { gt: now },
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  await recordAuditLog({
    actorEmail: normalizedHrEmail,
    action: 'HR_CANDIDATE_CHECK',
    entityType: 'USER',
    entityId: normalizedCandidateEmail,
    details: `HR queried active verified offers for ${normalizedCandidateEmail} (${offers.length} found)`,
  });

  const formatted: SelectiveDisclosureOfferView[] = offers.map((offer) =>
    buildSelectiveDisclosureOffer(offer, offer.consentGrants[0], normalizedHrEmail),
  );

  return {
    candidateEmail: normalizedCandidateEmail,
    offers: formatted,
  };
}
