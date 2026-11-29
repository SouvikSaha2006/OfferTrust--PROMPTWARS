import type { NextFunction, Request, Response } from 'express';
import { getHealthStatus } from '../services/healthService.js';

export async function healthCheck(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const health = await getHealthStatus();
    const statusCode = health.status === 'ok' ? 200 : 503;
    res.status(statusCode).json(health);
  } catch (err) {
    next(err);
  }
}
