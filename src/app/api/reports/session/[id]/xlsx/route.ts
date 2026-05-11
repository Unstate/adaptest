import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, authError } from "@/lib/auth";
import { idParam } from "@/lib/api";
import { toXlsx } from "@/lib/export";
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
        test: true,
        result: true,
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
    return new Response(await toXlsx(rows, "session"), {
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename=session-${id}.xlsx`,
      },
    });
  } catch (e) {
    return authError(e);
  }
}
