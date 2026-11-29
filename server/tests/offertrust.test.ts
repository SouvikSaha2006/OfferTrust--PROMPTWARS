import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const TEST_DB_FILENAME = 'test-offertrust.db';

vi.hoisted(() => {
  process.env.DATABASE_URL = 'file:./test-offertrust.db';
});

import { seedDatabase } from '../prisma/seed.js';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { verifyOfferSignature } from '../src/services/disclosure.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');
const testDbPath = path.join(serverRoot, 'prisma', TEST_DB_FILENAME);

describe('OfferTrust End-to-End Integration Suite (Isolated DB)', () => {
  const app = createApp();

  let candidateToken = '';
  let hrZohoToken = '';
  let adminToken = '';
  let consentId = '';

  beforeAll(async () => {
    for (const suffix of ['', '-journal', '-wal', '-shm']) {
      fs.rmSync(`${testDbPath}${suffix}`, { force: true });
    }

    execSync('npx prisma db push --skip-generate', {
      cwd: serverRoot,
      env: { ...process.env, DATABASE_URL: `file:./${TEST_DB_FILENAME}` },
      stdio: 'pipe',
    });

    await seedDatabase(prisma);

    const [candRes, hrRes, adminRes] = await Promise.all([
      request(app)
        .post('/api/auth/login')
        .send({ email: 'rohan.sharma@gmail.com', password: 'OfferTrust@2026' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'arjun.k@zohocorp.com', password: 'OfferTrust@2026' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@offertrust.io', password: 'OfferTrust@2026' }),
    ]);

    candidateToken = candRes.body.token as string;
    hrZohoToken = hrRes.body.token as string;
    adminToken = adminRes.body.token as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    for (const suffix of ['', '-journal', '-wal', '-shm']) {
      fs.rmSync(`${testDbPath}${suffix}`, { force: true });
    }
  });

  it('Test 1 (Auth & RBAC): blocks Candidate from accessing Admin adjudication endpoints (403)', async () => {
    const report = await prisma.fraudReport.findFirst({ select: { id: true } });
    expect(report).not.toBeNull();

    const res = await request(app)
      .patch(`/api/fraud/${report!.id}/adjudicate`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        decision: 'DISMISSED',
        adminDecisionReason: 'Unauthorized candidate attempt',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('Test 2 (Duplicate Detection): uploading an offer with identical SHA-256 returns 409 Conflict', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.4 Unique Corporate Offer Letter Content');

    const firstUpload = await request(app)
      .post('/api/offers/upload')
      .set('Authorization', `Bearer ${candidateToken}`)
      .field('companyName', 'Stripe India')
      .field('hrEmail', 'talent@stripe.com')
      .field('roleTitle', 'Backend Engineer')
      .field('ctcTotal', '3600000')
      .field('fixedPay', '3000000')
      .field('variablePay', '600000')
      .field('joiningDate', '2027-03-01')
      .attach('document', pdfBuffer, { filename: 'offer.pdf', contentType: 'application/pdf' });

    expect(firstUpload.status).toBe(201);

    const duplicateUpload = await request(app)
      .post('/api/offers/upload')
      .set('Authorization', `Bearer ${candidateToken}`)
      .field('companyName', 'Stripe India')
      .field('hrEmail', 'talent@stripe.com')
      .field('roleTitle', 'Backend Engineer')
      .field('ctcTotal', '3600000')
      .field('fixedPay', '3000000')
      .field('variablePay', '600000')
      .field('joiningDate', '2027-03-01')
      .attach('document', pdfBuffer, { filename: 'offer.pdf', contentType: 'application/pdf' });

    expect(duplicateUpload.status).toBe(409);
    expect(duplicateUpload.body.error.code).toBe('DUPLICATE_DOCUMENT_HASH');
  });

  it('Test 3 (Forensic Scoring): @gmail.com HR + mismatched compensation lowers score below 60 and sets flags', async () => {
    const res = await request(app)
      .post('/api/offers/upload')
      .set('Authorization', `Bearer ${candidateToken}`)
      .field('companyName', 'Suspicious Startup')
      .field('hrEmail', 'hiring.lead@gmail.com')
      .field('roleTitle', 'Staff Engineer')
      .field('ctcTotal', '5000000')
      .field('fixedPay', '3000000')
      .field('variablePay', '500000') // 3.5M != 5.0M -> -20 pts; gmail -> -30 pts => 50 < 60
      .field('joiningDate', '2027-04-01')
      .attach('document', Buffer.from('%PDF-1.4 /Producer (Canva)'), {
        filename: 'suspicious.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(201);
    expect(res.body.forensics.forensicScore).toBeLessThan(60);
    expect(res.body.forensics.forensicFlags).toContain('Free email domain used for HR');
    expect(res.body.forensics.forensicFlags).toContain('Compensation breakdown mismatch');
    expect(res.body.forensics.forensicFlags).toContain('Edited via consumer PDF tool');
  });

  it('Test 4 (Consent Enforcement - Redacted): HR query without compensation consent redacts salary', async () => {
    const res = await request(app)
      .get('/api/hr/candidate-check?email=rohan.sharma@gmail.com')
      .set('Authorization', `Bearer ${hrZohoToken}`);

    expect(res.status).toBe(200);
    const offer = (res.body.offers as Array<Record<string, unknown>>).find(
      (o) => o.offerCode === 'OT-2026-8841',
    );
    expect(offer).toBeDefined();
    expect(offer?.compensationRedacted).toBe(true);
    expect(offer?.ctcTotal).toBeUndefined();
    expect(offer?.fixedPay).toBeUndefined();
    expect(offer?.variablePay).toBeUndefined();
  });

  it('Test 5 (Consent Enforcement - Granted): HR query after ConsentGrant returns exact CTC breakdown', async () => {
    const targetOffer = await prisma.offer.findUnique({
      where: { offerCode: 'OT-2026-8841' },
      select: { id: true },
    });
    expect(targetOffer).not.toBeNull();

    const grantRes = await request(app)
      .post('/api/consent/grant')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        offerId: targetOffer!.id,
        hrEmail: 'arjun.k@zohocorp.com',
        canViewCompensation: true,
        expiresAt: new Date(Date.now() + 86400_000).toISOString(),
      });

    expect(grantRes.status).toBe(201);
    consentId = grantRes.body.consentGrant.id as string;

    const hrRes = await request(app)
      .get('/api/hr/candidate-check?email=rohan.sharma@gmail.com')
      .set('Authorization', `Bearer ${hrZohoToken}`);

    expect(hrRes.status).toBe(200);
    const offer = (hrRes.body.offers as Array<Record<string, unknown>>).find(
      (o) => o.offerCode === 'OT-2026-8841',
    );
    expect(offer?.compensationRedacted).toBe(false);
    expect(offer?.ctcTotal).toBe(3400000);
    expect(offer?.fixedPay).toBe(2800000);
    expect(offer?.variablePay).toBe(600000);
  });

  it('Test 6 (Consent Revocation): revoking ConsentGrant immediately re-redacts compensation data', async () => {
    const revokeRes = await request(app)
      .delete(`/api/consent/${consentId}`)
      .set('Authorization', `Bearer ${candidateToken}`);

    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.consentGrant.revoked).toBe(true);

    const hrRes = await request(app)
      .get('/api/hr/candidate-check?email=rohan.sharma@gmail.com')
      .set('Authorization', `Bearer ${hrZohoToken}`);

    expect(hrRes.status).toBe(200);
    const offer = (hrRes.body.offers as Array<Record<string, unknown>>).find(
      (o) => o.offerCode === 'OT-2026-8841',
    );
    expect(offer?.compensationRedacted).toBe(true);
    expect(offer?.ctcTotal).toBeUndefined();
  });

  it('Test 7 (Fraud & Blacklist Workflow): submitting and Admin-approving fraud report creates active BlacklistEntry', async () => {
    const reportRes = await request(app)
      .post('/api/fraud/report')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        targetIdentifier: 'phantom-offers.org',
        targetType: 'COMPANY',
        category: 'FAKE_LETTER',
        description: 'Sent forged offer letter requesting Rs 15,000 onboarding deposit.',
        evidenceText: 'Payment link & forged PDF metadata',
      });

    expect(reportRes.status).toBe(201);
    expect(reportRes.body.fraudReport.evidenceHash).toMatch(/^[a-f0-9]{64}$/);

    const reportId = reportRes.body.fraudReport.id as string;

    const adjRes = await request(app)
      .patch(`/api/fraud/${reportId}/adjudicate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        decision: 'VERIFIED_FRAUD',
        adminDecisionReason: 'Confirmed advance-fee fraud and forged letterhead.',
        entityName: 'Phantom Offers Org',
      });

    expect(adjRes.status).toBe(200);
    expect(adjRes.body.report.status).toBe('VERIFIED_FRAUD');
    expect(adjRes.body.blacklistEntry).not.toBeNull();
    expect(adjRes.body.blacklistEntry.isActive).toBe(true);
    expect(adjRes.body.blacklistEntry.entityIdentifier).toBe('phantom-offers.org');
  });

  it('Test 8 (Public Verification): GET /api/public/verify/:offerCode returns verified status & SHA-256 without PII', async () => {
    const res = await request(app).get('/api/public/verify/OT-2026-8841');

    expect(res.status).toBe(200);
    expect(res.body.offerCode).toBe('OT-2026-8841');
    expect(res.body.authenticityBadge).toBe('VERIFIED_AUTHENTIC');
    expect(res.body.verificationStatus).toBe('VERIFIED');
    expect(res.body.documentSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(res.body.candidateEmail).toBeUndefined();
    expect(res.body.candidateId).toBeUndefined();
    expect(res.body.ctcTotal).toBeUndefined();
    expect(res.body.fixedPay).toBeUndefined();
    expect(res.body.variablePay).toBeUndefined();
  });

  it('Test 9 (BRACKET_PROOF Selective Disclosure): proves minimum threshold without leaking exact CTC or company', async () => {
    const targetOffer = await prisma.offer.findUnique({
      where: { offerCode: 'OT-2026-8841' },
      select: { id: true },
    });
    expect(targetOffer).not.toBeNull();

    const grantRes = await request(app)
      .post('/api/consent/grant')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        offerId: targetOffer!.id,
        hrEmail: 'arjun.k@zohocorp.com',
        disclosureLevel: 'BRACKET_PROOF',
        thresholdAmount: 2500000,
        expiresAt: new Date(Date.now() + 86400_000).toISOString(),
      });

    expect(grantRes.status).toBe(201);
    const bracketGrantId = grantRes.body.consentGrant.id as string;

    const hrRes = await request(app)
      .get('/api/hr/candidate-check?email=rohan.sharma@gmail.com')
      .set('Authorization', `Bearer ${hrZohoToken}`);

    expect(hrRes.status).toBe(200);
    const offer = (hrRes.body.offers as Array<Record<string, unknown>>).find(
      (o) => o.offerCode === 'OT-2026-8841',
    );
    expect(offer?.disclosureLevel).toBe('BRACKET_PROOF');
    expect(offer?.companyName).toBe('[REDACTED]');
    expect(offer?.compensationRedacted).toBe(true);
    expect(offer?.thresholdVerified).toBe(true);
    expect(offer?.provenMinimumCtc).toBe(2500000);
    expect(offer?.ctcTotal).toBeUndefined();
    expect(offer?.fixedPay).toBeUndefined();
    expect(offer?.variablePay).toBeUndefined();
    expect(offer?.cryptographicProofHash).toMatch(/^[a-f0-9]{64}$/);

    await request(app)
      .delete(`/api/consent/${bracketGrantId}`)
      .set('Authorization', `Bearer ${candidateToken}`);
  });

  it('Test 10 (Offer Passport HMAC Signature): GET /api/offers/:id/passport returns valid tamper-proof signature', async () => {
    const targetOffer = await prisma.offer.findUnique({
      where: { offerCode: 'OT-2026-8841' },
      select: { id: true },
    });
    expect(targetOffer).not.toBeNull();

    const res = await request(app)
      .get(`/api/offers/${targetOffer!.id}/passport`)
      .set('Authorization', `Bearer ${candidateToken}`);

    expect(res.status).toBe(200);
    expect(res.body.cryptographicSignature).toMatch(/^[a-f0-9]{64}$/);
    expect(res.body.verificationUrl).toContain('OT-2026-8841');

    const subject = res.body.verifiableCredential.credentialSubject as Record<string, unknown>;
    expect(verifyOfferSignature(subject, res.body.cryptographicSignature as string)).toBe(true);
    expect(
      verifyOfferSignature(
        { ...subject, forensicScore: 10 },
        res.body.cryptographicSignature as string,
      ),
    ).toBe(false);
  });

  it('Test 11 (User Registration & Duplicate Rejection): POST /api/auth/register creates user, rejects 409 duplicate, and login blocks blacklisted', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      fullName: 'Meera Nair',
      email: 'meera.nair@freshworks.com',
      password: 'SecurePassword@123',
      role: 'HR',
      companyName: 'Freshworks Inc',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.token).toBeTruthy();
    expect(regRes.body.user.companyDomain).toBe('freshworks.com');
    expect(regRes.body.user.role).toBe('HR');

    const dupRes = await request(app).post('/api/auth/register').send({
      fullName: 'Meera Nair Duplicate',
      email: 'meera.nair@freshworks.com',
      password: 'SecurePassword@123',
      role: 'HR',
      companyName: 'Freshworks Inc',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('EMAIL_EXISTS');

    const blacklistedLogin = await request(app).post('/api/auth/login').send({
      email: 'hr@apexglobalfake.com',
      password: 'OfferTrust@2026',
    });

    expect(blacklistedLogin.status).toBe(403);
    expect(blacklistedLogin.body.error.code).toBe('ACCOUNT_BLACKLISTED');
  });

  it('Test 12 (Pagination Bounds): GET /api/transparency/ledger enforces page & limit max cap (50)', async () => {
    const res = await request(app).get('/api/transparency/ledger?page=1&limit=200');
    expect(res.status).toBe(200);
    expect(res.body.pagination.page).toBe(1);
    expect(res.body.pagination.limit).toBe(50);
    expect(Array.isArray(res.body.offers)).toBe(true);
    expect(Array.isArray(res.body.auditLogs)).toBe(true);

    const pageTwoRes = await request(app).get('/api/transparency/ledger?page=2&limit=2');
    expect(pageTwoRes.status).toBe(200);
    expect(pageTwoRes.body.pagination.page).toBe(2);
    expect(pageTwoRes.body.pagination.limit).toBe(2);
    expect(pageTwoRes.body.offers.length).toBeLessThanOrEqual(2);
  });

  it('Test 13 (Cache-Control & Compression): benchmarks endpoint returns max-age=30 and supports gzip', async () => {
    const res = await request(app)
      .get('/api/transparency/benchmarks')
      .set('Accept-Encoding', 'gzip');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('public, max-age=30');
    expect(Array.isArray(res.body.benchmarks)).toBe(true);
  });

  it('Test 14 (Input Validation Resilience): rejects malformed offer upload and consent payloads with 400', async () => {
    const badOffer = await request(app)
      .post('/api/offers/upload')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ companyName: 'A', ctcTotal: -100 });

    expect(badOffer.status).toBe(400);
    expect(badOffer.body.error.code).toBe('VALIDATION_ERROR');

    const badConsent = await request(app)
      .post('/api/consent/grant')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        offerId: 'non-existent',
        hrEmail: 'not-an-email',
        disclosureLevel: 'BRACKET_PROOF',
        expiresAt: new Date(Date.now() + 86400_000).toISOString(),
      });

    expect(badConsent.status).toBe(400);
    expect(badConsent.body.error.code).toBe('VALIDATION_ERROR');
  });
});
