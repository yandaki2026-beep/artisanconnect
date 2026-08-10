import { prisma } from '../lib/prisma';

export interface AuditDetails {
  action: string;
  userId?: string | null;
  details?: Record<string, unknown>;
  ip?: string;
}

export async function logAudit({
  action,
  userId = null,
  details,
  ip,
}: AuditDetails): Promise<void> {
  await prisma.auditLog.create({
    data: {
      action,
      userId: userId ?? null,
      details: details === undefined ? undefined : (details as object),
      ipAddress: ip,
    },
  });
}