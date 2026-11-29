import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import { signToken, type UserRole } from '../utils/jwt.js';
import { recordAuditLog } from './audit.service.js';

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'aol.com',
  'protonmail.com',
  'icloud.com',
]);

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: 'CANDIDATE' | 'HR';
  companyName?: string;
  companyDomain?: string;
}

export async function registerUser(input: RegisterInput) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const emailDomain = normalizedEmail.split('@')[1] ?? '';
  const extractedDomain =
    input.role === 'HR' ? (input.companyDomain?.trim().toLowerCase() || emailDomain) : null;
  const isFreeProvider = extractedDomain ? FREE_EMAIL_DOMAINS.has(extractedDomain) : false;

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: input.fullName.trim(),
        role: input.role,
        companyName: input.role === 'HR' ? (input.companyName?.trim() ?? null) : null,
        companyDomain: extractedDomain,
        isVerifiedOrg: false,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        companyName: true,
        companyDomain: true,
        isVerifiedOrg: true,
        isBlacklisted: true,
      },
    });

    await recordAuditLog(
      {
        actorEmail: created.email,
        action: 'USER_REGISTERED',
        entityType: 'USER',
        entityId: created.id,
        details:
          input.role === 'HR'
            ? `Registered HR account for ${created.companyName ?? 'Unknown'} (${extractedDomain}, ${isFreeProvider ? 'free email provider' : 'corporate domain'})`
            : 'Registered Candidate account',
      },
      tx,
    );

    return created;
  });

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role as UserRole,
  });

  return { user, token };
}

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.isBlacklisted) {
    throw new AppError(
      'This account is blocked due to an active fraud blacklist entry. Submit an appeal if you believe this is an error.',
      403,
      'ACCOUNT_BLACKLISTED',
    );
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role as UserRole,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      companyName: user.companyName,
      companyDomain: user.companyDomain,
      isVerifiedOrg: user.isVerifiedOrg,
      isBlacklisted: user.isBlacklisted,
    },
    token,
  };
}
