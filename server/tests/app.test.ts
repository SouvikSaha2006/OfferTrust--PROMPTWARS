import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { authenticate, authorizeRoles } from '../src/middleware/auth.js';
import { AppError } from '../src/utils/errors.js';
import { signToken } from '../src/utils/jwt.js';

describe('OfferTrust Server Core', () => {
  const app = createApp();

  it('returns 404 JSON on unknown route', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects unauthenticated requests in authenticate middleware', () => {
    const req = { headers: {} } as Request;
    const res = {} as Response;
    let capturedError: unknown;
    const next: NextFunction = (err?: unknown) => {
      capturedError = err;
    };

    authenticate(req, res, next);
    expect(capturedError).toBeInstanceOf(AppError);
    expect((capturedError as AppError).statusCode).toBe(401);
  });

  it('authorizes valid JWT and enforces RBAC roles', () => {
    const token = signToken({
      userId: 'user-1',
      email: 'priya.nair@razorpay.com',
      role: 'HR',
    });

    const req = {
      headers: { authorization: `Bearer ${token}` },
    } as Request;
    const res = {} as Response;
    let authError: unknown;

    authenticate(req, res, (err?: unknown) => {
      authError = err;
    });
    expect(authError).toBeUndefined();
    expect(req.user?.role).toBe('HR');

    let rbacForbidden: unknown;
    authorizeRoles('ADMIN')(req, res, (err?: unknown) => {
      rbacForbidden = err;
    });
    expect(rbacForbidden).toBeInstanceOf(AppError);
    expect((rbacForbidden as AppError).statusCode).toBe(403);

    let rbacAllowed: unknown;
    authorizeRoles('HR', 'ADMIN')(req, res, (err?: unknown) => {
      rbacAllowed = err;
    });
    expect(rbacAllowed).toBeUndefined();
  });
});
