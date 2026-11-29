import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';
import { getSignedOfferPassport } from '../services/disclosure.service.js';
import {
  issueVerifiedOffer,
  listOffersForActor,
  updateCandidateOfferStatus,
  uploadCandidateOffer,
  verifyOrRejectOffer,
} from '../services/offer.service.js';
import { AppError } from '../utils/errors.js';
import type {
  issueOfferSchema,
  updateOfferStatusSchema,
  uploadOfferSchema,
  verifyOfferSchema,
} from '../validators/schemas.js';

export async function uploadOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as z.infer<typeof uploadOfferSchema>;
    const result = await uploadCandidateOffer({
      candidateId: req.user.userId,
      candidateEmail: req.user.email,
      companyName: body.companyName,
      hrEmail: body.hrEmail,
      roleTitle: body.roleTitle,
      ctcTotal: body.ctcTotal,
      fixedPay: body.fixedPay,
      variablePay: body.variablePay,
      currency: body.currency,
      joiningDate: body.joiningDate,
      shareCompensationDefault: body.shareCompensationDefault,
      documentBuffer: req.file?.buffer,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function issueOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as z.infer<typeof issueOfferSchema>;
    const offer = await issueVerifiedOffer({
      hrUserId: req.user.userId,
      hrEmail: req.user.email,
      candidateEmail: body.candidateEmail,
      roleTitle: body.roleTitle,
      ctcTotal: body.ctcTotal,
      fixedPay: body.fixedPay,
      variablePay: body.variablePay,
      currency: body.currency,
      joiningDate: body.joiningDate,
      documentBuffer: req.file?.buffer,
    });
    res.status(201).json({ offer });
  } catch (err) {
    next(err);
  }
}

export async function verifyOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const offerId = req.params.id;
    if (typeof offerId !== 'string' || !offerId) {
      throw new AppError('Offer ID is required', 400, 'MISSING_OFFER_ID');
    }
    const body = req.body as z.infer<typeof verifyOfferSchema>;
    const offer = await verifyOrRejectOffer({
      offerId,
      actorUserId: req.user.userId,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      decision: body.decision,
      reason: body.reason,
    });
    res.status(200).json({ offer });
  } catch (err) {
    next(err);
  }
}

export async function updateOfferStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const offerId = req.params.id;
    if (typeof offerId !== 'string' || !offerId) {
      throw new AppError('Offer ID is required', 400, 'MISSING_OFFER_ID');
    }
    const body = req.body as z.infer<typeof updateOfferStatusSchema>;
    const offer = await updateCandidateOfferStatus({
      offerId,
      candidateId: req.user.userId,
      candidateEmail: req.user.email,
      status: body.status,
    });
    res.status(200).json({ offer });
  } catch (err) {
    next(err);
  }
}

export async function listMyOffers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : undefined;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
    const offers = await listOffersForActor({
      userId: req.user.userId,
      email: req.user.email,
      role: req.user.role,
      pagination: { page, limit },
    });
    res.status(200).json({ offers });
  } catch (err) {
    next(err);
  }
}

export async function getOfferPassport(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const offerId = req.params.id;
    if (typeof offerId !== 'string' || !offerId) {
      throw new AppError('Offer ID is required', 400, 'MISSING_OFFER_ID');
    }
    const passport = await getSignedOfferPassport({
      offerId,
      actorUserId: req.user.userId,
      actorRole: req.user.role,
    });
    res.status(200).json(passport);
  } catch (err) {
    next(err);
  }
}
