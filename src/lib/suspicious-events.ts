import { prisma } from "./db";
import type { SuspiciousEventType } from "@prisma/client";
export async function recordSuspiciousEvent(input: {
  sessionId: string;
  questionId?: string | null;
  type: SuspiciousEventType;
  metadata?: unknown;
  userAgent?: string | null;
  ipAddress?: string | null;
}) {
  const event = await prisma.suspiciousEvent.create({
    data: { ...input, metadata: input.metadata as object | undefined },
  });
  await prisma.auditLog.create({
    data: {
      sessionId: input.sessionId,
      action: "SUSPICIOUS_EVENT",
      entityType: "SuspiciousEvent",
      entityId: event.id,
      metadata: { type: input.type },
    },
  });
  return event;
}
