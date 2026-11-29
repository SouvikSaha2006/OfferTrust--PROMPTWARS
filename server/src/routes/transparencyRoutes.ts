import { Router } from 'express';
import { getBenchmarks } from '../controllers/transparencyController.js';

export const transparencyRouter = Router();

transparencyRouter.get('/benchmarks', getBenchmarks);
