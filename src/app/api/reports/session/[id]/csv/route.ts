import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, authError } from "@/lib/auth";
import { idParam } from "@/lib/api";
import { toCsv } from "@/lib/export";
export async function GET(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    const s = await prisma.testSession.findUniqueOrThrow({
      where: { id },
      include: {
        candidate: true,
        vacancy: { include: { company: true } },
        test: true,
        result: true,
        suspiciousEvents: true,
        answers: { include: { question: { include: { topic: true } } } },
      },
    });
    const rows = s.answers.map((a) => ({
      candidate: s.candidate.fullName,
      test: s.test.title,
      topic: a.question.topic.title,
      question: a.question.text,
      difficulty: a.question.difficulty,
      answer: a.answerText || JSON.stringify(a.selectedOptionIds),
      correct: a.isCorrect,
      score: a.score,
      maxScore: a.maxScore,
      totalPercent: s.result?.totalPercent ?? "",
    }));
    return new Response(toCsv(rows), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename=session-${id}.csv`,
      },
    });
  } catch (e) {
    return authError(e);
  }
}
