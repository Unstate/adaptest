import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { idParam } from "@/lib/api";
import { calculateResult } from "@/lib/scoring";
export async function POST(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    const answers = await prisma.candidateAnswer.findMany({
      where: { sessionId: id },
      include: { question: { include: { topic: true } } },
    });
    const events = await prisma.suspiciousEvent.findMany({
      where: { sessionId: id },
    });
    const r = calculateResult(answers, events);
    await prisma.topicResult.deleteMany({ where: { sessionId: id } });
    for (const t of r.topics)
      await prisma.topicResult.create({
        data: {
          sessionId: id,
          topicId: t.topicId,
          score: t.score,
          maxScore: t.maxScore,
          percent: t.percent,
          masteryScore: t.masteryScore,
        },
      });
    const result = await prisma.testResult.upsert({
      where: { sessionId: id },
      create: {
        sessionId: id,
        totalScore: r.totalScore,
        maxScore: r.maxScore,
        totalPercent: r.totalPercent,
        calculatedLevel: r.calculatedLevel,
        strengths: r.strengths,
        weaknesses: r.weaknesses,
        recommendation: r.recommendation,
        suspiciousEventsCount: r.suspiciousEventsCount,
      },
      update: {
        totalScore: r.totalScore,
        maxScore: r.maxScore,
        totalPercent: r.totalPercent,
        calculatedLevel: r.calculatedLevel,
        strengths: r.strengths,
        weaknesses: r.weaknesses,
        recommendation: r.recommendation,
        suspiciousEventsCount: r.suspiciousEventsCount,
      },
    });
    await prisma.testSession.update({
      where: { id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    await prisma.auditLog.create({
      data: {
        sessionId: id,
        action: "TEST_COMPLETED",
        entityType: "TestSession",
        entityId: id,
      },
    });
    return Response.json(result);
  } catch (e) {
    return authError(e);
  }
}
