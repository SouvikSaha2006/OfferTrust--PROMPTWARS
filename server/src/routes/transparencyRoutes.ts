import { Router } from 'express';
import { getAuditLedger, getBenchmarks } from '../controllers/transparencyController.js';

export const transparencyRouter = Router();

transparencyRouter.get('/benchmarks', getBenchmarks);
transparencyRouter.get('/ledger', getAuditLedger);
