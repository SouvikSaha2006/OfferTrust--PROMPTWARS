# OfferTrust

**Cryptographic Recruitment Offer Verification & Consent-Based Compensation Portal**

- **Live Web App:** https://client-rho-bice.vercel.app
- **API Health Endpoint:** https://offertrust-api.onrender.com/api/health
- **Tech Stack:** React 18, TypeScript, Vite, Tailwind CSS, Node.js, Express, Prisma ORM, SQLite, Zod, Vitest

---

## The Problem & How OfferTrust Works

Hiring pipelines face three recurring trust gaps: forged or tampered offer letters, unverified multi-offer inflation during salary negotiations, and over-sharing of sensitive candidate compensation details with third-party recruiters.

OfferTrust replaces ad-hoc PDF forwarding with verifiable cryptographic proofs and candidate-controlled disclosure:

- **Candidates:** Upload offer letters for automated forensic scoring, track offer lifecycle states (`OFFERED`, `ACCEPTED`, `DECLINED`, `WITHDRAWN`, `JOINED`), export signed Offer Passports, and issue time-bound, revocable consent passes to specific HR emails.
- **HR & Companies:** Issue pre-verified official offers directly from corporate domains, review pending candidate-uploaded offers, and run cross-offer checks that respect the candidate's active disclosure tier.
- **Public Verification:** Anyone can verify an offer code (such as `OT-2026-8841`) to inspect its authenticity status, issuer verification, forensic score, and SHA-256 fingerprint without exposing personal contact details or salary figures.
- **Trust & Safety:** Participants can file evidence-hashed fraud reports (`FAKE_LETTER`, `SALARY_INFLATION`, `IMPERSONATION`, `OFFER_SHOPPING_FRAUD`). Administrators adjudicate reports onto a public Blacklist Ledger, and flagged entities can submit formal appeals for review.

---

## System Architecture & Cryptographic Verification Flow

```text
+-----------------------------------------------------------------------------+
|                    Client (React 18 + Vite + Tailwind CSS)                  |
|  Public Verifier | Auth | Candidate Portal | HR Portal | Audit | Benchmarks |
+--------------------------------------+--------------------------------------+
                                       | HTTPS (JSON / Multipart FormData)
                                       v
+-----------------------------------------------------------------------------+
|                   REST API (Node.js + Express + TypeScript)                 |
|      Helmet -> Strict CORS -> Rate Limiter -> Zod Validation -> JWT/RBAC    |
+------+-------------------------------+-------------------------------+------+
       |                               |                               |
       v                               v                               v
+--------------+              +-----------------+             +---------------+
|   Forensic   |              |    Selective    |             |  Fraud &      |
|   Engine     |              | Disclosure Vault|             |  Blacklist    |
|              |              |                 |             |  Governance   |
| - SHA-256    |              | - Existence Only|             | - Evidence    |
| - 409 Dedup  |              | - Bracket Proof |             |   SHA-256     |
| - Risk Score |              | - Full Breakdown|             | - Adjudicate  |
+------+-------+              +--------+--------+             +-------+-------+
       |                               |                              |
       +-------------------------------+------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|               Chained Audit Log + Prisma ORM (SQLite Storage)               |
|    AuditLog[N].chainHash = SHA256(AuditLog[N-1].chainHash + EventPayload)   |
+-----------------------------------------------------------------------------+
```

### Core Cryptographic & Verification Mechanisms

- **SHA-256 Document Fingerprinting:** Every uploaded offer is hashed over both the binary file buffer and canonicalized offer metadata (`candidateEmail`, `companyName`, `hrEmail`, `roleTitle`, `ctcTotal`, `joiningDate`). Exact hash collisions are rejected with `409 Conflict`, and matching candidate/company/role submissions within 90 days trigger a near-duplicate flag.
- **Selective Disclosure Consent Passes:** Candidates control what HR teams see via time-bound, revocable `ConsentGrant` records across three privacy levels:
  - **Existence Only (`EXISTENCE_ONLY`):** Confirms a verified active offer exists while redacting employer name (`[REDACTED]`) and all compensation fields.
  - **Salary Bracket Proof (`BRACKET_PROOF`):** Proves `ctcTotal >= thresholdAmount` (e.g., `Verified >= ₹25,00,000`) with an HMAC proof hash while keeping the employer name and exact CTC redacted.
  - **Full Audited Breakdown (`FULL_BREAKDOWN`):** Unlocks the verified employer name along with `ctcTotal`, `fixedPay`, and `variablePay`.
- **HMAC-SHA256 Offer Passports:** `GET /api/offers/:id/passport` issues a W3C-aligned Verifiable Credential JSON payload signed with `HMAC-SHA256` and a shareable verification URL, verifiable in constant time without exposing candidate PII.
- **Forensic Trust Scoring & Chained Audit Logs:** Uploaded offers start at `100` and are deterministically scored against free HR email domains (`-30`), active blacklist matches (`-60`), compensation breakdown mismatches (`-20`), and consumer PDF editing tool metadata (`-15`). Every state mutation appends an `AuditLog` record chained to the previous record's `chainHash`.

---

## Repository Structure & API Reference

```text
OfferTrust--PROMPTWARS/
├── client/                     # React 18 + Vite + Tailwind CSS frontend
│   ├── public/                 # Static assets including favicon.svg
│   ├── src/
│   │   ├── components/         # Portal, ledger, dashboard, and auth views
│   │   ├── lib/                # Typed fetch wrapper (VITE_API_URL)
│   │   └── types/              # Shared TypeScript interfaces
│   ├── vercel.json             # SPA rewrite configuration
│   └── vite.config.ts
├── server/                     # Node.js + Express + TypeScript backend
│   ├── prisma/
│   │   ├── schema.prisma       # SQLite schema (User, Offer, ConsentGrant, etc.)
│   │   └── seed.ts             # CLI seed wrapper
│   ├── src/
│   │   ├── config/             # Environment and Prisma client setup
│   │   ├── controllers/        # Express request handlers
│   │   ├── middleware/         # JWT auth, RBAC, rate limits, multer, errors
│   │   ├── routes/             # REST route definitions
│   │   ├── services/           # Forensics, disclosure, offers, consent, audit
│   │   ├── utils/              # Errors, SHA-256 hashing, JWT helpers
│   │   └── validators/         # Zod request schemas
│   └── tests/                  # Vitest + Supertest integration suites
└── .github/workflows/ci.yml    # CI workflow (Prisma, typecheck, lint, test)
```

### Primary REST API Routes

| Prefix | Endpoints | Access | Purpose |
|---|---|---|---|
| `/api/health` | `GET /` | Public | Database connectivity and service health check |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me` | Public / JWT | Registration, login (blocks blacklisted users), current profile |
| `/api/offers` | `GET /my`, `POST /upload`, `POST /issue`, `PATCH /:id/verify`, `PATCH /:id/status`, `GET /:id/passport` | Candidate / HR / Admin | Offer upload, official issuance, verification, lifecycle, signed passport |
| `/api/consent` | `POST /grant`, `DELETE /:id` | Candidate | Create and revoke 3-tier selective disclosure passes |
| `/api/hr` | `GET /candidate-check?email=...` | HR / Admin | Cross-offer lookup with server-side redaction enforcement |
| `/api/transparency` | `GET /benchmarks`, `GET /ledger` | Public | Verified CTC benchmarks (zero PII) and SHA-256 audit ledger |
| `/api/public` | `GET /verify/:offerCode` | Public | Public offer authenticity check without salary or PII |
| `/api/fraud` | `POST /report`, `GET /reports`, `PATCH /:id/adjudicate` | Authenticated / Admin | Submit evidence-hashed fraud reports and adjudicate cases |
| `/api/blacklist` | `GET /`, `POST /:id/appeal` | Public / Authenticated | View active blacklist entries and submit appeals |

---

## Quickstart, Demo Accounts & Testing

### Pre-Seeded Demo Accounts

All seeded accounts use the password `OfferTrust@2026` (or can be accessed directly from the 1-Click Role Login cards in the UI):

| Role | Email | Notes |
|---|---|---|
| **Candidate** | `rohan.sharma@gmail.com` | Holds verified offers including sample code `OT-2026-8841` |
| **Verified HR** | `priya.nair@razorpay.com` | Verified corporate HR account (`razorpay.com`) |
| **Placement Admin** | `admin@offertrust.io` | Full fraud adjudication and audit oversight |

Sample public verification code: `OT-2026-8841`

### Environment Variables

Configure `/server/.env` (see `server/.env.example`) and `/client/.env` (see `client/.env.example`):

| Variable | Workspace | Default / Example | Description |
|---|---|---|---|
| `PORT` | `server` | `5000` | HTTP port for the Express server |
| `DATABASE_URL` | `server` | `"file:./dev.db"` | Prisma SQLite connection string |
| `JWT_SECRET` | `server` | *(32+ char secret)* | Signing key for JWTs and HMAC-SHA256 Offer Passports |
| `CLIENT_URL` | `server` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `VITE_API_URL` | `client` | `http://localhost:5000/api` | Base URL for frontend API requests |

### Local Development & Build Commands

```bash
# Install dependencies across all workspaces
npm install

# Generate Prisma client, push SQLite schema, and seed demo records
npx prisma generate --schema=server/prisma/schema.prisma
npm run db:push
npm run db:seed

# Start backend (port 5000) and frontend (port 5173) concurrently
npm run dev

# Build server and client for production
npm run build

# Run typechecking and ESLint across the monorepo
npm run typecheck
npm run lint
```

### Automated Integration Tests

Run the Vitest + Supertest suite (including isolated SQLite database integration tests covering RBAC, duplicate hash rejection, forensic scoring, 3-tier selective disclosure, consent revocation, fraud adjudication, Offer Passports, and user registration):

```bash
npm test
```
