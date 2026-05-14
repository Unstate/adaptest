import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { tokenParam } from "@/lib/api";
import { chooseNextQuestion } from "@/lib/adaptive-engine";
export async function POST(
  _: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  const token = await tokenParam(ctx);
  const s = await prisma.testSession.findUniqueOrThrow({
    where: { token },
    include: {
      test: {
        include: {
          topics: { include: { questions: { include: { options: true } } } },
        },
      },
      answers: {
        include: { question: { include: { topic: true } } },
        orderBy: { createdAt: "asc" },
      },
      topicResults: true,
    },
  });
  if (s.status === "COMPLETED")
    return Response.json({ error: "Сессия завершена" }, { status: 409 });
  if (s.status === "CANCELLED")
    return Response.json({ error: "Тест не пройден: вкладка была закрыта" }, { status: 409 });
  if (s.expiresAt < new Date()) {
    if (!["COMPLETED", "EXPIRED", "CANCELLED"].includes(s.status)) {
      await prisma.testSession.update({
        where: { id: s.id },
        data: { status: "EXPIRED" },
      });
    }
    return Response.json({ error: "Ссылка просрочена" }, { status: 410 });
  }
  const session = await prisma.testSession.update({
    where: { id: s.id },
    data: { status: "IN_PROGRESS", startedAt: s.startedAt ?? new Date() },
  });
  const nextQuestion = chooseNextQuestion({
    topics: s.test.topics,
    answers: s.answers,
    topicResults: s.topicResults,
  });
  await prisma.auditLog.create({
    data: {
      sessionId: s.id,
      action: "TEST_STARTED",
      entityType: "TestSession",
      entityId: s.id,
    },
  });
  return Response.json({ session, nextQuestion });
}
