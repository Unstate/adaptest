import { NextRequest } from "next/server";
import { idParam } from "@/lib/api";
import { authError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { selectAndRecordNextQuestion } from "@/lib/session-answer";

export async function POST(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    const session = await prisma.testSession.update({
      where: { id },
      data: { status: "IN_PROGRESS", startedAt: new Date() },
    });
    const choice = await selectAndRecordNextQuestion(id);
    await prisma.auditLog.create({
      data: {
        sessionId: id,
        action: "TEST_STARTED",
        entityType: "TestSession",
        entityId: id,
      },
    });
    return Response.json({
      session,
      nextQuestion: choice?.question ?? null,
      choiceReason: choice?.reason ?? null,
    });
  } catch (e) {
    return authError(e);
  }
}
