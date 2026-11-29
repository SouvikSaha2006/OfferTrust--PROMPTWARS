import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'aol.com',
  'protonmail.com',
  'icloud.com',
]);

const SUSPICIOUS_PDF_PRODUCERS = ['canva', 'ilovepdf', 'sejda', 'smallpdf', 'pdfescape'];

export interface ForensicInput {
  candidateEmail: string;
  companyName: string;
  hrEmail: string;
  roleTitle: string;
  ctcTotal: number;
  fixedPay: number;
  variablePay: number;
  joiningDate: Date;
  documentBuffer?: Buffer;
}

export interface ForensicAnalysisResult {
  documentSha256: string;
  forensicScore: number;
  forensicFlags: string[];
  nearDuplicateWarning: boolean;
}

export function computeOfferDocumentHash(
  input: Pick<
    ForensicInput,
    'candidateEmail' | 'companyName' | 'hrEmail' | 'roleTitle' | 'ctcTotal' | 'joiningDate' | 'documentBuffer'
  >,
): string {
  const hash = crypto.createHash('sha256');
  if (input.documentBuffer && input.documentBuffer.length > 0) {
    hash.update(input.documentBuffer);
  }
  const metadata = JSON.stringify({
    candidateEmail: input.candidateEmail.trim().toLowerCase(),
    companyName: input.companyName.trim().toLowerCase(),
    hrEmail: input.hrEmail.trim().toLowerCase(),
    roleTitle: input.roleTitle.trim().toLowerCase(),
    ctcTotal: input.ctcTotal,
    joiningDate: input.joiningDate.toISOString().slice(0, 10),
  });
  hash.update(metadata);
  return hash.digest('hex');
}

export async function analyzeOfferForensics(input: ForensicInput): Promise<ForensicAnalysisResult> {
  const documentSha256 = computeOfferDocumentHash(input);

  // 1. Exact duplicate check -> 409 Conflict
  const exactDuplicate = await prisma.offer.findUnique({
    where: { documentSha256 },
    select: { id: true, offerCode: true },
  });

  if (exactDuplicate) {
    throw new AppError(
      `Duplicate offer document detected (matches existing offer ${exactDuplicate.offerCode})`,
      409,
      'DUPLICATE_DOCUMENT_HASH',
    );
  }

  let score = 100;
  const flags: string[] = [];

  // 2. Near-duplicate check within 90 days
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const nearDuplicate = await prisma.offer.findFirst({
    where: {
      candidateEmail: input.candidateEmail.trim().toLowerCase(),
      companyName: input.companyName.trim(),
      roleTitle: input.roleTitle.trim(),
      createdAt: { gte: ninetyDaysAgo },
    },
    select: { offerCode: true },
  });

  const nearDuplicateWarning = nearDuplicate !== null;
  if (nearDuplicateWarning) {
    flags.push(`Near-duplicate offer detected within 90 days (${nearDuplicate.offerCode})`);
  }

  // 3. Free email domain check for HR (-30 pts)
  const hrEmailNormalized = input.hrEmail.trim().toLowerCase();
  const hrDomain = hrEmailNormalized.split('@')[1] ?? '';
  if (FREE_EMAIL_DOMAINS.has(hrDomain)) {
    score -= 30;
    flags.push('Free email domain used for HR');
  }

  // 4. Active BlacklistEntry check (-60 pts)
  const companyLower = input.companyName.trim().toLowerCase();
  const activeBlacklists = await prisma.blacklistEntry.findMany({
    where: { isActive: true },
    select: { entityName: true, entityIdentifier: true },
  });

  const matchesBlacklist = activeBlacklists.some((entry) => {
    const idLower = entry.entityIdentifier.toLowerCase();
    const nameLower = entry.entityName.toLowerCase();
    return (
      idLower === hrEmailNormalized ||
      idLower === hrDomain ||
      nameLower === companyLower ||
      idLower === companyLower
    );
  });

  if (matchesBlacklist) {
    score -= 60;
    flags.push('Entity matches active blacklist');
  }

  // 5. Compensation math check (-20 pts)
  if (Math.abs(input.fixedPay + input.variablePay - input.ctcTotal) > 100) {
    score -= 20;
    flags.push('Compensation breakdown mismatch');
  }

  // 6. PDF producer / consumer tool scan (-15 pts)
  if (input.documentBuffer && input.documentBuffer.length > 0) {
    const rawText = input.documentBuffer.toString('latin1').toLowerCase();
    const matchedTool = SUSPICIOUS_PDF_PRODUCERS.find((tool) => rawText.includes(tool));
    if (matchedTool) {
      score -= 15;
      flags.push('Edited via consumer PDF tool');
    }
  }

  const clampedScore = Math.max(0, Math.min(100, score));

  return {
    documentSha256,
    forensicScore: clampedScore,
    forensicFlags: flags,
    nearDuplicateWarning,
  };
}
