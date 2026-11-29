# OfferTrust — Cryptographic Offer Verification & Fraud Prevention Platform

OfferTrust is a full-stack TypeScript monorepo designed to eliminate employment offer letter fraud, prevent unauthorized compensation disclosure, and provide a tamper-evident audit trail for candidates, HR teams, and placement administrators.

---

## 1. Problem Statement Alignment Matrix

| # | Module | Core Capabilities | Backend Services & Routes | Frontend Component |
|---|---|---|---|---|
| 1 | **Forensic Offer Verification Engine** | SHA-256 document + metadata hashing, `409 Conflict` exact duplicate blocking, 90-day near-duplicate warning, deterministic scoring (free HR email `-30`, active blacklist `-60`, CTC math mismatch `-20`, consumer PDF tool `-15`), chained `AuditLog` | `forensic.service.ts`, `audit.service.ts`, `POST /api/offers/upload` | `CandidatePortal.tsx` |
| 2 | **Candidate & Consent Vault Portal** | Drag-and-drop PDF upload with instant forensic score, offer lifecycle tracking (`OFFERED`, `ACCEPTED`, `DECLINED`, `WITHDRAWN`, `JOINED`), time-bound & revocable `ConsentGrant` passes per HR email | `offer.service.ts`, `consent.service.ts`, `PATCH /api/offers/:id/status`, `POST /api/consent/grant`, `DELETE /api/consent/:id` | `CandidatePortal.tsx` |
| 3 | **HR & Company Portal** | Cryptographically signed official offer issuance (`VERIFIED`, score `100`), pending offer verification/rejection queue, **Consent-Gated Cross-Offer Check** with strict server-side salary redaction | `offer.service.ts`, `consent.service.ts`, `POST /api/offers/issue`, `PATCH /api/offers/:id/verify`, `GET /api/hr/candidate-check` | `HrPortal.tsx` |
| 4 | **Verification Registry, Audit Ledger & Transparency** | Searchable SHA-256 verification registry, tamper-evident hash-chained audit timeline, public offer verifier (`GET /api/public/verify/:offerCode`), zero-PII verified CTC benchmarks (min/median/avg/max + Fixed vs. Variable split) | `transparency.service.ts`, `GET /api/transparency/benchmarks`, `GET /api/transparency/ledger`, `GET /api/public/verify/:offerCode` | `AuditLedger.tsx`, `TransparencyDashboard.tsx`, `PublicVerifierHero.tsx` |
| 5 | **Fraud Reporting & Blacklist Governance** | Evidence-backed fraud reporting (`evidenceHash`), Admin adjudication (`VERIFIED_FRAUD` -> active `BlacklistEntry` or `DISMISSED`) with mandatory reason, public Blacklist Ledger, and entity appeal workflow | `blacklist.service.ts`, `POST /api/fraud/report`, `PATCH /api/fraud/:id/adjudicate`, `POST /api/blacklist/:id/appeal`, `GET /api/blacklist` | `FraudBlacklistPortal.tsx` |

---

## 2. System Architecture & Cryptographic Verification Flow

```text
+-----------------------------------------------------------------------------------+
|                        CLIENT (React 18 + Vite + Tailwind + WCAG 2.1 AA)          |
|  [Public Verifier Bar]  [1-Click Demo Auth]  [Candidate | HR | Audit | CTC | Mod] |
+-----------------------------------------+-----------------------------------------+
                                          | HTTPS / JSON / Multipart FormData
                                          v
+-----------------------------------------------------------------------------------+
|                        SERVER (Node.js + Express 4 + TypeScript)                  |
|  helmet() -> strict CORS -> express-rate-limit -> Zod validateBody -> JWT + RBAC  |
+----+-------------------------------+-------------------------------+--------------+
     |                               |                               |
     v                               v                               v
+--------------------+    +----------------------+    +-----------------------------+
| Forensic Engine    |    | Consent-Gated HR API |    | Fraud & Blacklist Engine    |
| 1. SHA-256(PDF+    |    | Check ConsentGrant:  |    | 1. Hash evidence (SHA-256)  |
|    metadata)       |    | - unexpired          |    | 2. Admin adjudicates        |
| 2. 409 if dup hash |    | - not revoked        |    | 3. Auto-creates             |
| 3. Deterministic   |    | - matching hrEmail   |    |    BlacklistEntry           |
|    risk scoring    |    | Else strip CTC/Pay   |    | 4. Supports entity appeals  |
+----+---------------+    +----------+-----------+    +--------------+--------------+
     |                               |                               |
     +-------------------------------+-------------------------------+
                                     |
                                     v
+-----------------------------------------------------------------------------------+
|                  TAMPER-EVIDENT AUDIT CHAIN + PRISMA (SQLite)                     |
|  AuditLog[N].chainHash = SHA256(AuditLog[N-1].chainHash + actor + action + time)  |
+-----------------------------------------------------------------------------------+
```

---

## 3. Security & Privacy Controls Checklist

- [x] **Role-Based Access Control (RBAC)**: `authenticate` (JWT Bearer verification) and `authorizeRoles(...roles)` (`CANDIDATE`, `HR`, `ADMIN`) enforce least-privilege access on all protected endpoints.
- [x] **SHA-256 Document Deduplication**: Every uploaded offer is fingerprinted over both binary file bytes and canonical metadata; exact duplicates are rejected with `409 Conflict` (`DUPLICATE_DOCUMENT_HASH`).
- [x] **Consent-Gated API Serialization**: `GET /api/hr/candidate-check` strictly omits `ctcTotal`, `fixedPay`, and `variablePay` from the serialized JSON response (`compensationRedacted: true`) unless `shareCompensationDefault` is `true` or an active, unexpired, unrevoked `ConsentGrant` exists for the requesting HR's email.
- [x] **Zero-PII Public Endpoints**: `GET /api/public/verify/:offerCode` and `GET /api/transparency/benchmarks` never expose candidate emails, IDs, or individual salary records.
- [x] **Rate Limiting**: `express-rate-limit` enforces `100 req / 15 min` across `/api` and a strict `15 req / 15 min` limit on authentication (`/api/auth/login`, `/api/auth/register`), offer uploads, and fraud report submissions.
- [x] **HTTP Hardening & Safe Errors**: `helmet()` security headers, strict `CLIENT_URL` CORS allowlist, Zod input validation, and centralized error handling that strips stack traces when `NODE_ENV=production`.
- [x] **Tamper-Evident Audit Chain**: Every state transition writes an `AuditLog` entry whose `chainHash` incorporates the previous entry's `chainHash`.

---

## 4. Local Setup & Environment Variables

### Prerequisites
- Node.js `>= 20` (tested on Node `v22` / `v24`)
- npm `>= 10`

### Environment Variables (`/server/.env`)
Copy `server/.env.example` to `server/.env` (already pre-configured for local development):

```env
PORT=4000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_URL="file:./dev.db"
JWT_SECRET=offertrust-dev-secret-change-in-production-32chars
JWT_EXPIRES_IN=7d
```

### Quick Start

```bash
# 1. Install all workspace dependencies
npm install

# 2. Generate Prisma client, push SQLite schema, and seed demo data
npx prisma generate --schema=server/prisma/schema.prisma
npm run db:push
npm run db:seed

# 3. Start both API server (port 4000) and Vite client (port 5173)
npm run dev
```

### Verification Commands

```bash
# TypeScript strict check across server & client
npm run typecheck

# ESLint check across monorepo
npm run lint

# Run isolated server integration tests + client tests
npm test

# Production build
npm run build
```

### Pre-Seeded Demo Accounts (Password: `OfferTrust@2026`)
- **Candidate**: `rohan.sharma@gmail.com`
- **Verified HR**: `priya.nair@razorpay.com` / `arjun.k@zohocorp.com`
- **Placement Admin**: `admin@offertrust.io`
