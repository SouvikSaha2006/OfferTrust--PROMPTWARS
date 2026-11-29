import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import { recordAuditLog } from './audit.service.js';

export type TargetType = 'CANDIDATE' | 'HR' | 'COMPANY';
export type FraudCategory =
  | 'FAKE_LETTER'
  | 'SALARY_INFLATION'
  | 'IMPERSONATION'
  | 'OFFER_SHOPPING_FRAUD';

export interface SubmitFraudReportInput {
  offerId?: string;
  targetIdentifier: string;
  targetType: TargetType;
  reporterId: string;
  reporterEmail: string;
  category: FraudCategory;
  description: string;
  evidenceText?: string;
  evidenceBuffer?: Buffer;
}

export async function submitFraudReport(input: SubmitFraudReportInput) {
  if (input.offerId) {
    const offerExists = await prisma.offer.findUnique({
      where: { id: input.offerId },
      select: { id: true },
    });
    if (!offerExists) {
      throw new AppError('Referenced offer not found', 404, 'OFFER_NOT_FOUND');
    }
  }

  const hash = crypto.createHash('sha256');
  if (input.evidenceBuffer && input.evidenceBuffer.length > 0) {
    hash.update(input.evidenceBuffer);
  }
  hash.update(
    JSON.stringify({
      targetIdentifier: input.targetIdentifier.trim().toLowerCase(),
      category: input.category,
      description: input.description.trim(),
      evidenceText: input.evidenceText?.trim() ?? '',
    }),
  );
  const evidenceHash = hash.digest('hex');

  return prisma.$transaction(async (tx) => {
    const report = await tx.fraudReport.create({
      data: {
        offerId: input.offerId ?? null,
        targetIdentifier: input.targetIdentifier.trim(),
        targetType: input.targetType,
        reporterId: input.reporterId,
        category: input.category,
        description: input.description.trim(),
        evidenceHash,
        status: 'UNDER_REVIEW',
        appealStatus: 'NONE',
      },
    });

    await recordAuditLog(
      {
        actorEmail: input.reporterEmail,
        action: 'FRAUD_REPORT_SUBMITTED',
        entityType: 'FRAUD_REPORT',
        entityId: report.id,
        details: `Submitted ${input.category} report against ${report.targetIdentifier}`,
      },
      tx,
    );

    return report;
  });
}

export async function adjudicateFraudReport(params: {
  reportId: string;
  adminEmail: string;
  decision: 'VERIFIED_FRAUD' | 'DISMISSED';
  adminDecisionReason: string;
  entityName?: string;
}) {
  const report = await prisma.fraudReport.findUnique({
    where: { id: params.reportId },
  });

  if (!report) {
    throw new AppError('Fraud report not found', 404, 'FRAUD_REPORT_NOT_FOUND');
  }

  if (!params.adminDecisionReason.trim()) {
    throw new AppError('Admin decision reason is mandatory', 400, 'MISSING_DECISION_REASON');
  }

  return prisma.$transaction(async (tx) => {
    const updatedReport = await tx.fraudReport.update({
      where: { id: report.id },
      data: {
        status: params.decision,
        adminDecisionReason: params.adminDecisionReason.trim(),
      },
    });

    let blacklistEntry = null;
    if (params.decision === 'VERIFIED_FRAUD') {
      const normalizedId = report.targetIdentifier.trim().toLowerCase();
      blacklistEntry = await tx.blacklistEntry.upsert({
        where: { entityIdentifier: normalizedId },
        update: {
          isActive: true,
          reason: params.adminDecisionReason.trim(),
          evidenceHash: report.evidenceHash,
          fraudReportId: report.id,
        },
        create: {
          entityName: params.entityName?.trim() || report.targetIdentifier.trim(),
          entityIdentifier: normalizedId,
          entityType: report.targetType,
          reason: params.adminDecisionReason.trim(),
          evidenceHash: report.evidenceHash,
          fraudReportId: report.id,
          isActive: true,
        },
      });

      await tx.user.updateMany({
        where: {
          OR: [{ email: normalizedId }, { companyDomain: normalizedId }, { companyName: report.targetIdentifier.trim() }],
        },
        data: { isBlacklisted: true },
      });
    }

    await recordAuditLog(
      {
        actorEmail: params.adminEmail,
        action:
          params.decision === 'VERIFIED_FRAUD'
            ? 'FRAUD_VERIFIED_AND_BLACKLISTED'
            : 'FRAUD_REPORT_DISMISSED',
        entityType: 'FRAUD_REPORT',
        entityId: updatedReport.id,
        details: `Admin adjudicated report ${updatedReport.id} as ${params.decision}: ${params.adminDecisionReason.trim()}`,
      },
      tx,
    );

    return {
      report: updatedReport,
      blacklistEntry,
    };
  });
}

export async function submitBlacklistAppeal(params: {
  blacklistId: string;
  actorEmail: string;
  appealText: string;
}) {
  const entry = await prisma.blacklistEntry.findUnique({
    where: { id: params.blacklistId },
  });

  if (!entry) {
    throw new AppError('Blacklist entry not found', 404, 'BLACKLIST_ENTRY_NOT_FOUND');
  }

  return prisma.$transaction(async (tx) => {
    const updatedReport = await tx.fraudReport.update({
      where: { id: entry.fraudReportId },
      data: {
        appealText: params.appealText.trim(),
        appealStatus: 'PENDING',
      },
    });

    await recordAuditLog(
      {
        actorEmail: params.actorEmail,
        action: 'BLACKLIST_APPEAL_SUBMITTED',
        entityType: 'BLACKLIST',
        entityId: entry.id,
        details: `Appeal submitted for ${entry.entityName} (${entry.entityIdentifier})`,
      },
      tx,
    );

    return {
      blacklistId: entry.id,
      fraudReportId: updatedReport.id,
      appealStatus: updatedReport.appealStatus,
      appealText: updatedReport.appealText,
    };
  });
}

export async function listBlacklistEntries() {
  return prisma.blacklistEntry.findMany({
    include: {
      fraudReport: {
        select: {
          id: true,
          category: true,
          status: true,
          adminDecisionReason: true,
          appealText: true,
          appealStatus: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listFraudReports() {
  return prisma.fraudReport.findMany({
    orderBy: { createdAt: 'desc' },
  });
}
