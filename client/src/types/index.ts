export type UserRole = 'CANDIDATE' | 'HR' | 'ADMIN';
export type DisclosureLevel = 'EXISTENCE_ONLY' | 'BRACKET_PROOF' | 'FULL_BREAKDOWN';
export type OfferLifecycleStatus = 'OFFERED' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'JOINED';
export type VerificationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
export type FraudCategory =
  | 'FAKE_LETTER'
  | 'SALARY_INFLATION'
  | 'IMPERSONATION'
  | 'OFFER_SHOPPING_FRAUD';
export type TargetEntityType = 'CANDIDATE' | 'HR' | 'COMPANY';
export type PortalTabId = 'candidate' | 'hr' | 'audit' | 'transparency' | 'fraud';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  companyName?: string | null;
  companyDomain?: string | null;
  isVerifiedOrg?: boolean;
  isBlacklisted?: boolean;
}

export interface ConsentGrant {
  id: string;
  offerId: string;
  candidateId: string;
  hrEmail: string;
  canViewCompensation: boolean;
  disclosureLevel: DisclosureLevel;
  thresholdAmount?: number | null;
  expiresAt: string;
  revoked: boolean;
  createdAt: string;
}

export interface OfferRecord {
  id: string;
  offerCode: string;
  candidateId: string;
  candidateEmail: string;
  companyName: string;
  hrEmail: string;
  roleTitle: string;
  ctcTotal: number;
  fixedPay: number;
  variablePay: number;
  currency: string;
  joiningDate: string;
  verificationStatus: VerificationStatus;
  candidateStatus: OfferLifecycleStatus;
  documentSha256: string;
  forensicScore: number;
  forensicFlags?: string;
  shareCompensationDefault: boolean;
  createdAt: string;
  consentGrants?: ConsentGrant[];
}

export interface HrCandidateOfferView {
  id: string;
  offerCode: string;
  verifiedOfferExists: boolean;
  companyName: string;
  roleTitle: string;
  currency: string;
  joiningDate: string;
  verificationStatus: string;
  candidateStatus: string;
  forensicScore: number;
  disclosureLevel: DisclosureLevel;
  compensationRedacted: boolean;
  thresholdVerified?: boolean;
  provenMinimumCtc?: number | null;
  ctcTotal?: number;
  fixedPay?: number;
  variablePay?: number;
  cryptographicProofHash: string;
}

export interface VerifiableOfferPassport {
  verifiableCredential: {
    '@context': string[];
    type: string[];
    issuer: string;
    issuanceDate: string;
    credentialSubject: {
      offerCode: string;
      companyName: string;
      roleTitle: string;
      verificationStatus: string;
      forensicScore: number;
      documentSha256: string;
    };
  };
  verificationUrl: string;
  cryptographicSignature: string;
}

export interface PublicVerificationResult {
  offerCode: string;
  authenticityBadge: 'VERIFIED_AUTHENTIC' | 'PENDING_REVIEW' | 'FLAGGED_OR_REJECTED' | 'EXPIRED';
  verificationStatus: string;
  companyName: string;
  roleTitle: string;
  issuerVerified: boolean;
  forensicScore: number;
  documentSha256: string;
  auditChainHash: string | null;
  issuedAt: string;
}

export interface BenchmarkEntry {
  companyName: string;
  roleTitle: string;
  currency: string;
  sampleSize: number;
  minCtc: number;
  medianCtc: number;
  avgCtc: number;
  avgFixedPay: number;
  avgVariablePay: number;
  maxCtc: number;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  chainHash: string;
  createdAt: string;
}

export interface FraudReportRecord {
  id: string;
  offerId: string | null;
  targetIdentifier: string;
  targetType: TargetEntityType;
  reporterId: string;
  category: FraudCategory;
  description: string;
  evidenceHash: string;
  status: 'UNDER_REVIEW' | 'VERIFIED_FRAUD' | 'DISMISSED';
  adminDecisionReason: string | null;
  appealText: string | null;
  appealStatus: 'NONE' | 'PENDING' | 'REVIEWED';
  createdAt: string;
}

export interface BlacklistEntryRecord {
  id: string;
  entityName: string;
  entityIdentifier: string;
  entityType: TargetEntityType;
  reason: string;
  evidenceHash: string;
  fraudReportId: string;
  isActive: boolean;
  createdAt: string;
  fraudReport?: {
    id: string;
    category: string;
    status: string;
    adminDecisionReason: string | null;
    appealText: string | null;
    appealStatus: string;
  };
}
