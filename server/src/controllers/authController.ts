import type { NextFunction, Request, Response } from 'express';
import { loginUser, registerUser } from '../services/auth.service.js';
import { AppError } from '../utils/errors.js';
import type { z } from 'zod';
import type { loginSchema, registerSchema } from '../validators/schemas.js';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as z.infer<typeof registerSchema>;
    const result = await registerUser(body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as z.infer<typeof loginSchema>;
    const result = await loginUser(body.email, body.password);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export function me(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    return;
  }
  res.status(200).json({ user: req.user });
}
