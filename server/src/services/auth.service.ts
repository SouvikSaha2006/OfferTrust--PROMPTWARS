import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import { signToken, type UserRole } from '../utils/jwt.js';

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

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
      fullName: input.fullName.trim(),
      role: input.role,
      companyName: input.companyName?.trim() ?? null,
      companyDomain: input.companyDomain?.trim().toLowerCase() ?? null,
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
