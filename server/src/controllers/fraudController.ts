import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';
import {
  adjudicateFraudReport,
  listBlacklistEntries,
  listFraudReports,
  submitBlacklistAppeal,
  submitFraudReport,
} from '../services/blacklist.service.js';
import { AppError } from '../utils/errors.js';
import type {
  adjudicateFraudSchema,
  blacklistAppealSchema,
  fraudReportSchema,
} from '../validators/schemas.js';

export async function createFraudReport(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as z.infer<typeof fraudReportSchema>;
    const report = await submitFraudReport({
      offerId: body.offerId,
      targetIdentifier: body.targetIdentifier,
      targetType: body.targetType,
      reporterId: req.user.userId,
      reporterEmail: req.user.email,
      category: body.category,
      description: body.description,
      evidenceText: body.evidenceText,
      evidenceBuffer: req.file?.buffer,
    });
    res.status(201).json({ fraudReport: report });
  } catch (err) {
    next(err);
  }
}

export async function adjudicateFraud(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const reportId = req.params.id;
    if (typeof reportId !== 'string' || !reportId) {
      throw new AppError('Fraud report ID is required', 400, 'MISSING_REPORT_ID');
    }
    const body = req.body as z.infer<typeof adjudicateFraudSchema>;
    const result = await adjudicateFraudReport({
      reportId,
      adminEmail: req.user.email,
      decision: body.decision,
      adminDecisionReason: body.adminDecisionReason,
      entityName: body.entityName,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function appealBlacklist(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const blacklistId = req.params.id;
    if (typeof blacklistId !== 'string' || !blacklistId) {
      throw new AppError('Blacklist ID is required', 400, 'MISSING_BLACKLIST_ID');
    }
    const body = req.body as z.infer<typeof blacklistAppealSchema>;
    const result = await submitBlacklistAppeal({
      blacklistId,
      actorEmail: req.user.email,
      appealText: body.appealText,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getBlacklist(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : undefined;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
    const entries = await listBlacklistEntries({ page, limit });
    res.status(200).json({ entries });
  } catch (err) {
    next(err);
  }
}

export async function getFraudReports(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : undefined;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
    const reports = await listFraudReports({ page, limit });
    res.status(200).json({ reports });
  } catch (err) {
    next(err);
  }
}
