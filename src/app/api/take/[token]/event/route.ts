import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { tokenParam } from "@/lib/api";
import { recordSuspiciousEvent } from "@/lib/suspicious-events";
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  const token = await tokenParam(ctx);
  const p = await req.json();
  const s = await prisma.testSession.findUniqueOrThrow({ where: { token } });
  const event = await recordSuspiciousEvent({
    sessionId: s.id,
    questionId: p.questionId,
    type: p.type,
    metadata: p.metadata,
    userAgent: req.headers.get("user-agent"),
    ipAddress: req.headers.get("x-forwarded-for"),
  });
  return Response.json(event);
}
