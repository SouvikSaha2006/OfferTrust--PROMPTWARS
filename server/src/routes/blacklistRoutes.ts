import { Router } from 'express';
import { appealBlacklist } from '../controllers/fraudController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../validators/common.js';
import { blacklistAppealSchema } from '../validators/schemas.js';

export const blacklistRouter = Router();

blacklistRouter.post(
  '/:id/appeal',
  authenticate,
  validateBody(blacklistAppealSchema),
  appealBlacklist,
);
