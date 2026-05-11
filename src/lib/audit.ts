import { prisma } from "./db";
import type { AuditAction } from "@prisma/client";
export async function audit(data: {
  userId?: string | null;
  sessionId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  metadata?: unknown;
}) {
  try {
    await prisma.auditLog.create({
      data: { ...data, metadata: data.metadata as object | undefined },
    });
  } catch {}
}
