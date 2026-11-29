import { Router } from 'express';
import {
  adjudicateFraud,
  createFraudReport,
  getFraudReports,
} from '../controllers/fraudController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { strictLimiter } from '../middleware/rateLimit.js';
import { uploadSingleDocument } from '../middleware/upload.js';
import { validateBody } from '../validators/common.js';
import { adjudicateFraudSchema, fraudReportSchema } from '../validators/schemas.js';

export const fraudRouter = Router();

fraudRouter.get('/reports', authenticate, authorizeRoles('ADMIN'), getFraudReports);

fraudRouter.post(
  '/report',
  strictLimiter,
  authenticate,
  uploadSingleDocument,
  validateBody(fraudReportSchema),
  createFraudReport,
);

fraudRouter.patch(
  '/:id/adjudicate',
  authenticate,
  authorizeRoles('ADMIN'),
  validateBody(adjudicateFraudSchema),
  adjudicateFraud,
);
