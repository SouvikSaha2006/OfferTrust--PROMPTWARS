import { Router } from 'express';
import { createConsentGrant, deleteConsentGrant } from '../controllers/consentController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { validateBody } from '../validators/common.js';
import { grantConsentSchema } from '../validators/schemas.js';

export const consentRouter = Router();

consentRouter.post(
  '/grant',
  authenticate,
  authorizeRoles('CANDIDATE'),
  validateBody(grantConsentSchema),
  createConsentGrant,
);

consentRouter.delete('/:id', authenticate, authorizeRoles('CANDIDATE'), deleteConsentGrant);
