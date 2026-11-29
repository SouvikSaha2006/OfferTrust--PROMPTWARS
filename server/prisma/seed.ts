import { pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { computeAuditChainHash, sha256 } from '../src/utils/hash.js';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    return;
  }

  const passwordHash = await bcrypt.hash('OfferTrust@2026', 10);

  // 1. Users: 1 Admin, 2 Verified HRs, 1 Unverified HR, 3 Candidates
  const admin = await prisma.user.create({
    data: {
      email: 'admin@offertrust.io',
      passwordHash,
      fullName: 'Siddharth Menon',
      role: 'ADMIN',
      companyName: 'OfferTrust Governance',
      companyDomain: 'offertrust.io',
      isVerifiedOrg: true,
    },
  });

  const hrRazorpay = await prisma.user.create({
    data: {
      email: 'priya.nair@razorpay.com',
      passwordHash,
      fullName: 'Priya Nair',
      role: 'HR',
      companyName: 'Razorpay Technologies',
      companyDomain: 'razorpay.com',
      isVerifiedOrg: true,
    },
  });

  const hrZoho = await prisma.user.create({
    data: {
      email: 'arjun.k@zohocorp.com',
      passwordHash,
      fullName: 'Arjun Krishnamurthy',
      role: 'HR',
      companyName: 'Zoho Corporation',
      companyDomain: 'zohocorp.com',
      isVerifiedOrg: true,
    },
  });

  const hrUnverified = await prisma.user.create({
    data: {
      email: 'hr@apexglobalfake.com',
      passwordHash,
      fullName: 'Rakesh Verma',
      role: 'HR',
      companyName: 'Apex Global Fake Consultancy',
      companyDomain: 'apexglobalfake.com',
      isVerifiedOrg: false,
      isBlacklisted: true,
    },
  });

  const candidate1 = await prisma.user.create({
    data: {
      email: 'rohan.sharma@gmail.com',
      passwordHash,
      fullName: 'Rohan Sharma',
      role: 'CANDIDATE',
    },
  });

  const candidate2 = await prisma.user.create({
    data: {
      email: 'ananya.iyer@outlook.com',
      passwordHash,
      fullName: 'Ananya Iyer',
      role: 'CANDIDATE',
    },
  });

  const candidate3 = await prisma.user.create({
    data: {
      email: 'vikram.patel@yahoo.com',
      passwordHash,
      fullName: 'Vikram Patel',
      role: 'CANDIDATE',
    },
  });

  // 2. 6 Realistic Offers across all verification & candidate statuses
  const offer1 = await prisma.offer.create({
    data: {
      offerCode: 'OT-2026-8841',
      candidateId: candidate1.id,
      candidateEmail: candidate1.email,
      companyName: 'Razorpay Technologies',
      hrEmail: hrRazorpay.email,
      roleTitle: 'Senior Backend Engineer',
      ctcTotal: 3400000,
      fixedPay: 2800000,
      variablePay: 600000,
      currency: 'INR',
      joiningDate: new Date('2026-12-15T00:00:00.000Z'),
      verificationStatus: 'VERIFIED',
      candidateStatus: 'ACCEPTED',
      documentSha256: sha256('OT-2026-8841-razorpay-rohan-sharma'),
      forensicScore: 98,
      forensicFlags: JSON.stringify([]),
      shareCompensationDefault: false,
    },
  });

  const offer2 = await prisma.offer.create({
    data: {
      offerCode: 'OT-2026-8842',
      candidateId: candidate2.id,
      candidateEmail: candidate2.email,
      companyName: 'Zoho Corporation',
      hrEmail: hrZoho.email,
      roleTitle: 'Staff Frontend Architect',
      ctcTotal: 3800000,
      fixedPay: 3200000,
      variablePay: 600000,
      currency: 'INR',
      joiningDate: new Date('2026-11-10T00:00:00.000Z'),
      verificationStatus: 'VERIFIED',
      candidateStatus: 'JOINED',
      documentSha256: sha256('OT-2026-8842-zoho-ananya-iyer'),
      forensicScore: 99,
      forensicFlags: JSON.stringify([]),
      shareCompensationDefault: true,
    },
  });

  const offer3 = await prisma.offer.create({
    data: {
      offerCode: 'OT-2026-8843',
      candidateId: candidate2.id,
      candidateEmail: candidate2.email,
      companyName: 'Razorpay Technologies',
      hrEmail: hrRazorpay.email,
      roleTitle: 'Product Security Lead',
      ctcTotal: 4200000,
      fixedPay: 3500000,
      variablePay: 700000,
      currency: 'INR',
      joiningDate: new Date('2027-01-05T00:00:00.000Z'),
      verificationStatus: 'VERIFIED',
      candidateStatus: 'OFFERED',
      documentSha256: sha256('OT-2026-8843-razorpay-ananya-iyer'),
      forensicScore: 96,
      forensicFlags: JSON.stringify([]),
      shareCompensationDefault: false,
    },
  });

  const offer4 = await prisma.offer.create({
    data: {
      offerCode: 'OT-2026-8844',
      candidateId: candidate3.id,
      candidateEmail: candidate3.email,
      companyName: 'Zoho Corporation',
      hrEmail: hrZoho.email,
      roleTitle: 'Data Platform Engineer',
      ctcTotal: 2600000,
      fixedPay: 2200000,
      variablePay: 400000,
      currency: 'INR',
      joiningDate: new Date('2027-01-12T00:00:00.000Z'),
      verificationStatus: 'PENDING_VERIFICATION',
      candidateStatus: 'OFFERED',
      documentSha256: sha256('OT-2026-8844-zoho-vikram-patel'),
      forensicScore: 84,
      forensicFlags: JSON.stringify(['AWAITING_HR_COUNTERSIGN']),
      shareCompensationDefault: false,
    },
  });

  const offer5 = await prisma.offer.create({
    data: {
      offerCode: 'OT-2026-8845',
      candidateId: candidate3.id,
      candidateEmail: candidate3.email,
      companyName: 'Apex Global Fake Consultancy',
      hrEmail: hrUnverified.email,
      roleTitle: 'Principal Cloud Architect',
      ctcTotal: 7500000,
      fixedPay: 6000000,
      variablePay: 1500000,
      currency: 'INR',
      joiningDate: new Date('2026-12-20T00:00:00.000Z'),
      verificationStatus: 'REJECTED',
      candidateStatus: 'WITHDRAWN',
      documentSha256: sha256('OT-2026-8845-apex-vikram-patel'),
      forensicScore: 18,
      forensicFlags: JSON.stringify([
        'UNVERIFIED_ISSUER_DOMAIN',
        'METADATA_PRODUCER_MISMATCH',
        'BLACKLISTED_ENTITY',
      ]),
      shareCompensationDefault: false,
    },
  });

  const offer6 = await prisma.offer.create({
    data: {
      offerCode: 'OT-2026-8846',
      candidateId: candidate1.id,
      candidateEmail: candidate1.email,
      companyName: 'Razorpay Technologies',
      hrEmail: hrRazorpay.email,
      roleTitle: 'Site Reliability Engineer',
      ctcTotal: 2900000,
      fixedPay: 2500000,
      variablePay: 400000,
      currency: 'INR',
      joiningDate: new Date('2026-10-01T00:00:00.000Z'),
      verificationStatus: 'EXPIRED',
      candidateStatus: 'DECLINED',
      documentSha256: sha256('OT-2026-8846-razorpay-rohan-sharma'),
      forensicScore: 95,
      forensicFlags: JSON.stringify(['OFFER_WINDOW_ELAPSED']),
      shareCompensationDefault: false,
    },
  });

  // 3. Consent Grants
  await prisma.consentGrant.create({
    data: {
      offerId: offer1.id,
      candidateId: candidate1.id,
      hrEmail: hrZoho.email,
      canViewCompensation: false,
      expiresAt: new Date('2027-02-01T00:00:00.000Z'),
      revoked: false,
    },
  });

  // 4. 2 Fraud Reports
  const fraudReport1 = await prisma.fraudReport.create({
    data: {
      offerId: offer5.id,
      targetIdentifier: 'Apex Global Fake Consultancy',
      targetType: 'COMPANY',
      reporterId: candidate3.id,
      category: 'FAKE_LETTER',
      description:
        'Issuer demanded upfront security deposit after sending an unverified offer letter with forged PDF metadata.',
      evidenceHash: sha256('evidence-apex-global-fake-consultancy-001'),
      status: 'VERIFIED_FRAUD',
      adminDecisionReason:
        'Confirmed forged letterhead, unverified domain, and advance-fee solicitation pattern.',
      appealStatus: 'NONE',
    },
  });

  const fraudReport2 = await prisma.fraudReport.create({
    data: {
      offerId: offer3.id,
      targetIdentifier: candidate2.email,
      targetType: 'CANDIDATE',
      reporterId: hrRazorpay.id,
      category: 'SALARY_INFLATION',
      description:
        'Discrepancy reported during background verification regarding prior competing offer CTC breakdown.',
      evidenceHash: sha256('evidence-salary-inflation-review-002'),
      status: 'UNDER_REVIEW',
      appealText: 'Original offer letter was amended with retention bonus; awaiting HR confirmation.',
      appealStatus: 'PENDING',
    },
  });

  // 5. 1 Active Blacklist Entry
  const blacklistEntry = await prisma.blacklistEntry.create({
    data: {
      entityName: 'Apex Global Fake Consultancy',
      entityIdentifier: 'apexglobalfake.com',
      entityType: 'COMPANY',
      reason: 'Confirmed fake offer letter issuance and advance-fee recruitment scam.',
      evidenceHash: fraudReport1.evidenceHash,
      fraudReportId: fraudReport1.id,
      isActive: true,
    },
  });

  // 6. Chained Audit Logs
  const auditEvents = [
    {
      actorEmail: admin.email,
      action: 'ORG_VERIFIED',
      entityType: 'USER',
      entityId: hrRazorpay.id,
      details: 'Verified organization domain razorpay.com for Razorpay Technologies',
      timestamp: '2026-11-01T09:00:00.000Z',
    },
    {
      actorEmail: admin.email,
      action: 'ORG_VERIFIED',
      entityType: 'USER',
      entityId: hrZoho.id,
      details: 'Verified organization domain zohocorp.com for Zoho Corporation',
      timestamp: '2026-11-01T09:15:00.000Z',
    },
    {
      actorEmail: hrRazorpay.email,
      action: 'OFFER_ISSUED',
      entityType: 'OFFER',
      entityId: offer1.id,
      details: `Issued verified offer ${offer1.offerCode} to ${candidate1.email}`,
      timestamp: '2026-11-05T10:30:00.000Z',
    },
    {
      actorEmail: hrZoho.email,
      action: 'OFFER_ISSUED',
      entityType: 'OFFER',
      entityId: offer2.id,
      details: `Issued verified offer ${offer2.offerCode} to ${candidate2.email}`,
      timestamp: '2026-11-08T11:45:00.000Z',
    },
    {
      actorEmail: candidate3.email,
      action: 'FRAUD_REPORT_SUBMITTED',
      entityType: 'FRAUD_REPORT',
      entityId: fraudReport1.id,
      details: `Submitted FAKE_LETTER report against ${fraudReport1.targetIdentifier}`,
      timestamp: '2026-11-15T14:20:00.000Z',
    },
    {
      actorEmail: admin.email,
      action: 'ENTITY_BLACKLISTED',
      entityType: 'BLACKLIST',
      entityId: blacklistEntry.id,
      details: `Blacklisted ${blacklistEntry.entityName} (${blacklistEntry.entityIdentifier})`,
      timestamp: '2026-11-16T16:00:00.000Z',
    },
    {
      actorEmail: hrRazorpay.email,
      action: 'FRAUD_REPORT_SUBMITTED',
      entityType: 'FRAUD_REPORT',
      entityId: fraudReport2.id,
      details: `Submitted SALARY_INFLATION review for offer ${offer3.offerCode}`,
      timestamp: '2026-11-20T12:10:00.000Z',
    },
  ];

  let previousHash = 'GENESIS_OFFERTRUST_AUDIT_CHAIN_V1';
  for (const event of auditEvents) {
    const chainHash = computeAuditChainHash({
      previousHash,
      actorEmail: event.actorEmail,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      details: event.details,
      timestamp: event.timestamp,
    });

    await prisma.auditLog.create({
      data: {
        actorEmail: event.actorEmail,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        details: event.details,
        chainHash,
        createdAt: new Date(event.timestamp),
      },
    });

    previousHash = chainHash;
  }

  // Silence unused variable warning if offer4/offer6 are not referenced later
  void offer4;
  void offer6;
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  const prisma = new PrismaClient();
  seedDatabase(prisma)
    .then(() => {
      console.log('OfferTrust database seeded successfully.');
    })
    .catch((err: unknown) => {
      console.error('Failed to seed OfferTrust database:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
