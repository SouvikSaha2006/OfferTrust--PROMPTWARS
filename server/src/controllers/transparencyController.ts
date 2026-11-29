import type { NextFunction, Request, Response } from 'express';
import {
  getCompensationBenchmarks,
  getVerificationAndAuditLedger,
  verifyOfferPublicly,
} from '../services/transparency.service.js';
import { AppError } from '../utils/errors.js';

export async function getBenchmarks(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const companyName =
      typeof req.query.companyName === 'string' ? req.query.companyName : undefined;
    const roleTitle = typeof req.query.roleTitle === 'string' ? req.query.roleTitle : undefined;
    const benchmarks = await getCompensationBenchmarks({ companyName, roleTitle });
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.status(200).json({ benchmarks });
  } catch (err) {
    next(err);
  }
}

export async function publicVerifyOffer(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const offerCode = req.params.offerCode;
    if (typeof offerCode !== 'string' || !offerCode) {
      throw new AppError('Offer code is required', 400, 'MISSING_OFFER_CODE');
    }
    const verification = await verifyOfferPublicly(offerCode);
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.status(200).json(verification);
  } catch (err) {
    next(err);
  }
}

export async function getAuditLedger(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : undefined;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
    const ledger = await getVerificationAndAuditLedger(search, { page, limit });
    res.status(200).json(ledger);
  } catch (err) {
    next(err);
  }
}
