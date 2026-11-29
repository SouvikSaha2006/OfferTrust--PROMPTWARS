import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    fullName: z.string().min(2).max(100),
    role: z.enum(['CANDIDATE', 'HR']),
    companyName: z.string().min(2).max(120).optional(),
    companyDomain: z.string().min(3).max(120).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'HR' && (!data.companyName || data.companyName.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['companyName'],
        message: 'Company name is required for HR accounts',
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const uploadOfferSchema = z.object({
  companyName: z.string().min(2).max(120),
  hrEmail: z.string().email(),
  roleTitle: z.string().min(2).max(120),
  ctcTotal: z.coerce.number().positive(),
  fixedPay: z.coerce.number().nonnegative(),
  variablePay: z.coerce.number().nonnegative(),
  currency: z.string().min(3).max(10).default('INR'),
  joiningDate: z.coerce.date(),
  shareCompensationDefault: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
});

export const issueOfferSchema = z.object({
  candidateEmail: z.string().email(),
  roleTitle: z.string().min(2).max(120),
  ctcTotal: z.coerce.number().positive(),
  fixedPay: z.coerce.number().nonnegative(),
  variablePay: z.coerce.number().nonnegative(),
  currency: z.string().min(3).max(10).default('INR'),
  joiningDate: z.coerce.date(),
});

export const verifyOfferSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  reason: z.string().max(500).optional(),
});

export const updateOfferStatusSchema = z.object({
  status: z.enum(['OFFERED', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'JOINED']),
});

export const grantConsentSchema = z.object({
  offerId: z.string().min(1),
  hrEmail: z.string().email(),
  canViewCompensation: z.boolean().optional(),
  disclosureLevel: z
    .enum(['EXISTENCE_ONLY', 'BRACKET_PROOF', 'FULL_BREAKDOWN'])
    .optional(),
  thresholdAmount: z.coerce.number().positive().optional(),
  expiresAt: z.coerce.date(),
});

export const fraudReportSchema = z.object({
  offerId: z.string().min(1).optional(),
  targetIdentifier: z.string().min(2).max(150),
  targetType: z.enum(['CANDIDATE', 'HR', 'COMPANY']),
  category: z.enum([
    'FAKE_LETTER',
    'SALARY_INFLATION',
    'IMPERSONATION',
    'OFFER_SHOPPING_FRAUD',
  ]),
  description: z.string().min(10).max(2000),
  evidenceText: z.string().max(2000).optional(),
});

export const adjudicateFraudSchema = z.object({
  decision: z.enum(['VERIFIED_FRAUD', 'DISMISSED']),
  adminDecisionReason: z.string().min(5).max(1000),
  entityName: z.string().min(2).max(150).optional(),
});

export const blacklistAppealSchema = z.object({
  appealText: z.string().min(10).max(2000),
});
