import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { computeAuditChainHash } from '../utils/hash.js';

const GENESIS_HASH = 'GENESIS_OFFERTRUST_AUDIT_CHAIN_V1';

export interface AuditInput {
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}

type DbClient = PrismaClient | Prisma.TransactionClient;

export async function recordAuditLog(input: AuditInput, db: DbClient = prisma) {
  const lastEntry = await db.auditLog.findFirst({
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: { chainHash: true },
  });

  const previousHash = lastEntry?.chainHash ?? GENESIS_HASH;
  const now = new Date();
  const chainHash = computeAuditChainHash({
    previousHash,
    actorEmail: input.actorEmail,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    details: input.details,
    timestamp: now.toISOString(),
  });

  return db.auditLog.create({
    data: {
      actorEmail: input.actorEmail,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      details: input.details,
      chainHash,
      createdAt: now,
    },
  });
}
