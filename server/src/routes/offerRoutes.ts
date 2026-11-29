import { Router } from 'express';
import {
  getOfferPassport,
  issueOffer,
  listMyOffers,
  updateOfferStatus,
  uploadOffer,
  verifyOffer,
} from '../controllers/offerController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { strictLimiter } from '../middleware/rateLimit.js';
import { uploadSingleDocument } from '../middleware/upload.js';
import { validateBody } from '../validators/common.js';
import {
  issueOfferSchema,
  updateOfferStatusSchema,
  uploadOfferSchema,
  verifyOfferSchema,
} from '../validators/schemas.js';

export const offerRouter = Router();

offerRouter.get('/my', authenticate, listMyOffers);
offerRouter.get('/:id/passport', authenticate, getOfferPassport);

offerRouter.post(
  '/upload',
  strictLimiter,
  authenticate,
  authorizeRoles('CANDIDATE'),
  uploadSingleDocument,
  validateBody(uploadOfferSchema),
  uploadOffer,
);

offerRouter.post(
  '/issue',
  strictLimiter,
  authenticate,
  authorizeRoles('HR'),
  uploadSingleDocument,
  validateBody(issueOfferSchema),
  issueOffer,
);

offerRouter.patch(
  '/:id/verify',
  authenticate,
  authorizeRoles('HR', 'ADMIN'),
  validateBody(verifyOfferSchema),
  verifyOffer,
);

offerRouter.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('CANDIDATE'),
  validateBody(updateOfferStatusSchema),
  updateOfferStatus,
);
