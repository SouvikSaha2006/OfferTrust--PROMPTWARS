import { Router } from 'express';
import { authRouter } from './authRoutes.js';
import { blacklistRouter } from './blacklistRoutes.js';
import { consentRouter } from './consentRoutes.js';
import { fraudRouter } from './fraudRoutes.js';
import { healthRouter } from './healthRoutes.js';
import { hrRouter } from './hrRoutes.js';
import { offerRouter } from './offerRoutes.js';
import { publicRouter } from './publicRoutes.js';
import { transparencyRouter } from './transparencyRoutes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/offers', offerRouter);
apiRouter.use('/consent', consentRouter);
apiRouter.use('/hr', hrRouter);
apiRouter.use('/transparency', transparencyRouter);
apiRouter.use('/public', publicRouter);
apiRouter.use('/fraud', fraudRouter);
apiRouter.use('/blacklist', blacklistRouter);
