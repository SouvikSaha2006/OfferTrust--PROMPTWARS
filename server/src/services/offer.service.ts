import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import type { UserRole } from '../utils/jwt.js';
import { recordAuditLog } from './audit.service.js';
import { analyzeOfferForensics, computeOfferDocumentHash } from './forensic.service.js';

export type VerificationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
export type CandidateStatus = 'OFFERED' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'JOINED';

export interface UploadOfferInput {
  candidateId: string;
  candidateEmail: string;
  companyName: string;
  hrEmail: string;
  roleTitle: string;
  ctcTotal: number;
  fixedPay: number;
  variablePay: number;
  currency?: string;
  joiningDate: Date;
  shareCompensationDefault?: boolean;
  documentBuffer?: Buffer;
}

export interface IssueOfferInput {
  hrUserId: string;
  hrEmail: string;
  candidateEmail: string;
  roleTitle: string;
  ctcTotal: number;
  fixedPay: number;
  variablePay: number;
  currency?: string;
  joiningDate: Date;
  documentBuffer?: Buffer;
}

async function generateUniqueOfferCode(): Promise<string> {
  const year = new Date().getUTCFullYear();
  for (let attempt = 0; attempt < 10; attempt++) {
    const suffix = crypto.randomInt(1000, 9999);
    const candidateCode = `OT-${year}-${suffix}`;
    const existing = await prisma.offer.findUnique({
      where: { offerCode: candidateCode },
      select: { id: true },
    });
    if (!existing) {
      return candidateCode;
    }
  }
  return `OT-${year}-${Date.now().toString().slice(-6)}`;
}

export async function uploadCandidateOffer(input: UploadOfferInput) {
  const forensics = await analyzeOfferForensics({
    candidateEmail: input.candidateEmail,
    companyName: input.companyName,
    hrEmail: input.hrEmail,
    roleTitle: input.roleTitle,
    ctcTotal: input.ctcTotal,
    fixedPay: input.fixedPay,
    variablePay: input.variablePay,
    joiningDate: input.joiningDate,
    documentBuffer: input.documentBuffer,
  });

  const offerCode = await generateUniqueOfferCode();

  return prisma.$transaction(async (tx) => {
    const offer = await tx.offer.create({
      data: {
        offerCode,
        candidateId: input.candidateId,
        candidateEmail: input.candidateEmail.trim().toLowerCase(),
        companyName: input.companyName.trim(),
        hrEmail: input.hrEmail.trim().toLowerCase(),
        roleTitle: input.roleTitle.trim(),
        ctcTotal: input.ctcTotal,
        fixedPay: input.fixedPay,
        variablePay: input.variablePay,
        currency: input.currency ?? 'INR',
        joiningDate: input.joiningDate,
        verificationStatus: 'PENDING_VERIFICATION',
        candidateStatus: 'OFFERED',
        documentSha256: forensics.documentSha256,
        forensicScore: forensics.forensicScore,
        forensicFlags: JSON.stringify(forensics.forensicFlags),
        shareCompensationDefault: input.shareCompensationDefault ?? false,
      },
    });

    await recordAuditLog(
      {
        actorEmail: input.candidateEmail.trim().toLowerCase(),
        action: 'OFFER_UPLOADED',
        entityType: 'OFFER',
        entityId: offer.id,
        details: `Candidate uploaded offer ${offer.offerCode} (${offer.companyName}) with forensicScore=${offer.forensicScore}`,
      },
      tx,
    );

    return {
      offer,
      forensics,
    };
  });
}

export async function issueVerifiedOffer(input: IssueOfferInput) {
  const hrUser = await prisma.user.findUnique({
    where: { id: input.hrUserId },
    select: { id: true, email: true, companyName: true, isVerifiedOrg: true, isBlacklisted: true },
  });

  if (!hrUser || !hrUser.isVerifiedOrg || hrUser.isBlacklisted || !hrUser.companyName) {
    throw new AppError(
      'Only verified, non-blacklisted HR organizations can issue pre-verified offers',
      403,
      'UNVERIFIED_HR_ORG',
    );
  }

  const candidateEmailNormalized = input.candidateEmail.trim().toLowerCase();
  const candidate = await prisma.user.findUnique({
    where: { email: candidateEmailNormalized },
    select: { id: true, email: true, role: true },
  });

  if (!candidate) {
    throw new AppError(
      `Candidate account not found for email ${candidateEmailNormalized}`,
      404,
      'CANDIDATE_NOT_FOUND',
    );
  }

  const documentSha256 = computeOfferDocumentHash({
    candidateEmail: candidateEmailNormalized,
    companyName: hrUser.companyName,
    hrEmail: hrUser.email,
    roleTitle: input.roleTitle,
    ctcTotal: input.ctcTotal,
    joiningDate: input.joiningDate,
    documentBuffer: input.documentBuffer,
  });

  const existingHash = await prisma.offer.findUnique({
    where: { documentSha256 },
    select: { offerCode: true },
  });

  if (existingHash) {
    throw new AppError(
      `Duplicate offer document detected (matches ${existingHash.offerCode})`,
      409,
      'DUPLICATE_DOCUMENT_HASH',
    );
  }

  const offerCode = await generateUniqueOfferCode();

  return prisma.$transaction(async (tx) => {
    const offer = await tx.offer.create({
      data: {
        offerCode,
        candidateId: candidate.id,
        candidateEmail: candidate.email,
        companyName: hrUser.companyName!,
        hrEmail: hrUser.email,
        roleTitle: input.roleTitle.trim(),
        ctcTotal: input.ctcTotal,
        fixedPay: input.fixedPay,
        variablePay: input.variablePay,
        currency: input.currency ?? 'INR',
        joiningDate: input.joiningDate,
        verificationStatus: 'VERIFIED',
        candidateStatus: 'OFFERED',
        documentSha256,
        forensicScore: 100,
        forensicFlags: JSON.stringify([]),
        shareCompensationDefault: false,
      },
    });

    await recordAuditLog(
      {
        actorEmail: hrUser.email,
        action: 'OFFER_ISSUED',
        entityType: 'OFFER',
        entityId: offer.id,
        details: `Verified HR issued offer ${offer.offerCode} to ${candidate.email}`,
      },
      tx,
    );

    return offer;
  });
}

export async function verifyOrRejectOffer(params: {
  offerId: string;
  actorUserId: string;
  actorEmail: string;
  actorRole: UserRole;
  decision: 'VERIFIED' | 'REJECTED';
  reason?: string;
}) {
  const offer = await prisma.offer.findUnique({ where: { id: params.offerId } });
  if (!offer) {
    throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
  }

  if (params.actorRole === 'HR') {
    const hrUser = await prisma.user.findUnique({
      where: { id: params.actorUserId },
      select: { isVerifiedOrg: true, companyName: true, email: true },
    });
    if (!hrUser?.isVerifiedOrg) {
      throw new AppError('Only verified HR accounts can verify offers', 403, 'UNVERIFIED_HR_ORG');
    }
    const sameOrg =
      offer.hrEmail.toLowerCase() === hrUser.email.toLowerCase() ||
      (hrUser.companyName !== null &&
        offer.companyName.toLowerCase() === hrUser.companyName.toLowerCase());
    if (!sameOrg) {
      throw new AppError('HR can only verify offers belonging to their organization', 403, 'FORBIDDEN');
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.offer.update({
      where: { id: offer.id },
      data: { verificationStatus: params.decision },
    });

    await recordAuditLog(
      {
        actorEmail: params.actorEmail,
        action: params.decision === 'VERIFIED' ? 'OFFER_VERIFIED' : 'OFFER_REJECTED',
        entityType: 'OFFER',
        entityId: updated.id,
        details: `Offer ${updated.offerCode} marked ${params.decision}${params.reason ? `: ${params.reason}` : ''}`,
      },
      tx,
    );

    return updated;
  });
}

export async function updateCandidateOfferStatus(params: {
  offerId: string;
  candidateId: string;
  candidateEmail: string;
  status: CandidateStatus;
}) {
  const offer = await prisma.offer.findUnique({ where: { id: params.offerId } });
  if (!offer) {
    throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
  }

  if (offer.candidateId !== params.candidateId) {
    throw new AppError('You can only update the status of your own offers', 403, 'FORBIDDEN');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.offer.update({
      where: { id: offer.id },
      data: { candidateStatus: params.status },
    });

    await recordAuditLog(
      {
        actorEmail: params.candidateEmail,
        action: 'OFFER_STATUS_UPDATED',
        entityType: 'OFFER',
        entityId: updated.id,
        details: `Candidate updated ${updated.offerCode} status to ${params.status}`,
      },
      tx,
    );

    return updated;
  });
}

export async function listOffersForActor(params: {
  userId: string;
  email: string;
  role: UserRole;
}) {
  if (params.role === 'CANDIDATE') {
    return prisma.offer.findMany({
      where: { candidateId: params.userId },
      include: {
        consentGrants: {
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  if (params.role === 'HR') {
    const hrUser = await prisma.user.findUnique({
      where: { id: params.userId },
      select: { companyName: true },
    });
    return prisma.offer.findMany({
      where: {
        OR: [
          { hrEmail: params.email.toLowerCase() },
          ...(hrUser?.companyName ? [{ companyName: hrUser.companyName }] : []),
          { verificationStatus: 'PENDING_VERIFICATION' },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  return prisma.offer.findMany({
    orderBy: { createdAt: 'desc' },
  });
}
