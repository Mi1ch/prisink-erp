import type { AuditAction, AuditActorType, Prisma } from "@prisma/client";
import type { Tx } from "@/lib/db/tenant";

export interface AuditEntry {
  businessId: string;
  actorUserId: string | null;
  actorType?: AuditActorType;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  reason?: string | null;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}

/** Writes an audit record in the same transaction as the change it describes. */
export async function audit(tx: Tx, entry: AuditEntry): Promise<void> {
  await tx.auditLog.create({
    data: {
      businessId: entry.businessId,
      actorType: entry.actorType ?? "USER",
      actorUserId: entry.actorUserId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      reason: entry.reason ?? null,
      before: entry.before,
      after: entry.after,
      ipAddress: entry.ipAddress ?? null,
    },
  });
}
