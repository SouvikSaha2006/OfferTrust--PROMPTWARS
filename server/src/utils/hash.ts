import crypto from 'node:crypto';

export function sha256(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export interface AuditChainPayload {
  previousHash: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  timestamp: string;
}

export function computeAuditChainHash(payload: AuditChainPayload): string {
  const canonical = JSON.stringify({
    previousHash: payload.previousHash,
    actorEmail: payload.actorEmail,
    action: payload.action,
    entityType: payload.entityType,
    entityId: payload.entityId,
    details: payload.details,
    timestamp: payload.timestamp,
  });
  return sha256(canonical);
}
