import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { idParam } from "@/lib/api";
import { chooseNextQuestion } from "@/lib/adaptive-engine";
export async function POST(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    const s = await prisma.testSession.update({
      where: { id },
      data: { status: "IN_PROGRESS", startedAt: new Date() },
      include: {
        test: { include: { topics: { include: { questions: true } } } },
        answers: { include: { question: { include: { topic: true } } } },
        topicResults: true,
      },
    });
    const q = chooseNextQuestion({
      topics: s.test.topics,
      answers: s.answers,
      topicResults: s.topicResults,
    });
    await prisma.auditLog.create({
      data: {
        sessionId: id,
        action: "TEST_STARTED",
        entityType: "TestSession",
        entityId: id,
      },
    });
    return Response.json({ session: s, nextQuestion: q });
  } catch (e) {
    return authError(e);
  }
}
