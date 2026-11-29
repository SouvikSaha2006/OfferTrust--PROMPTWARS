import { Router } from 'express';
import { publicVerifyOffer } from '../controllers/transparencyController.js';

export const publicRouter = Router();

publicRouter.get('/verify/:offerCode', publicVerifyOffer);
