import { NextRequest } from "next/server";
import { tokenParam } from "@/lib/api";
import { prisma } from "@/lib/db";
import { selectAndRecordNextQuestion } from "@/lib/session-answer";

export async function POST(
  _: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  const token = await tokenParam(ctx);
  const session = await prisma.testSession.update({
    where: { token },
    data: { status: "IN_PROGRESS", startedAt: new Date() },
  });
  const choice = await selectAndRecordNextQuestion(session.id);
  await prisma.auditLog.create({
    data: {
      sessionId: session.id,
      action: "TEST_STARTED",
      entityType: "TestSession",
      entityId: session.id,
    },
  });
  return Response.json({
    session,
    nextQuestion: choice?.question ?? null,
    choiceReason: choice?.reason ?? null,
  });
}
