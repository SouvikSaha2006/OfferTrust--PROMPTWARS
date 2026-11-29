import { Router } from 'express';
import { login, me, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { strictLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../validators/common.js';
import { loginSchema, registerSchema } from '../validators/schemas.js';

export const authRouter = Router();

authRouter.post('/register', strictLimiter, validateBody(registerSchema), register);
authRouter.post('/login', strictLimiter, validateBody(loginSchema), login);
authRouter.get('/me', authenticate, me);
