import { Router } from 'express';
import { hrCandidateCheck } from '../controllers/consentController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

export const hrRouter = Router();

hrRouter.get('/candidate-check', authenticate, authorizeRoles('HR', 'ADMIN'), hrCandidateCheck);
