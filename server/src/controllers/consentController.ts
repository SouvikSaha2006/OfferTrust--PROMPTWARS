import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';
import {
  checkCandidateOffersForHr,
  grantConsent,
  revokeConsent,
} from '../services/consent.service.js';
import { AppError } from '../utils/errors.js';
import type { grantConsentSchema } from '../validators/schemas.js';

export async function createConsentGrant(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as z.infer<typeof grantConsentSchema>;
    const grant = await grantConsent({
      offerId: body.offerId,
      candidateId: req.user.userId,
      candidateEmail: req.user.email,
      hrEmail: body.hrEmail,
      canViewCompensation: body.canViewCompensation,
      disclosureLevel: body.disclosureLevel,
      thresholdAmount: body.thresholdAmount,
      expiresAt: body.expiresAt,
    });
    res.status(201).json({ consentGrant: grant });
  } catch (err) {
    next(err);
  }
}

export async function deleteConsentGrant(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const consentId = req.params.id;
    if (typeof consentId !== 'string' || !consentId) {
      throw new AppError('Consent ID is required', 400, 'MISSING_CONSENT_ID');
    }
    const grant = await revokeConsent({
      consentId,
      candidateId: req.user.userId,
      candidateEmail: req.user.email,
    });
    res.status(200).json({ consentGrant: grant });
  } catch (err) {
    next(err);
  }
}

export async function hrCandidateCheck(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const emailParam = req.query.email;
    if (typeof emailParam !== 'string' || !emailParam.includes('@')) {
      throw new AppError('Valid candidate email query parameter is required', 400, 'INVALID_EMAIL');
    }
    const result = await checkCandidateOffersForHr({
      candidateEmail: emailParam,
      requestingHrEmail: req.user.email,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
