import type { NextFunction, Request, Response } from 'express';
import {
  getCompensationBenchmarks,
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
    res.status(200).json(verification);
  } catch (err) {
    next(err);
  }
}
