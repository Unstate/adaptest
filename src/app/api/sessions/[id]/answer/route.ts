import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { idParam } from "@/lib/api";
import { evaluateAnswer } from "@/lib/scoring";
import { chooseNextQuestion, updateMastery } from "@/lib/adaptive-engine";
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    const p = await req.json();
    const question = await prisma.question.findUniqueOrThrow({
      where: { id: p.questionId },
      include: { options: true, topic: true },
    });
    const ev = evaluateAnswer(question, p);
    const maxScore = question.weight * question.difficulty;
    const ans = await prisma.candidateAnswer.create({
      data: {
        sessionId: id,
        questionId: question.id,
        answerText: p.answerText,
        selectedOptionIds: p.selectedOptionIds || [],
        isCorrect: ev.isCorrect,
        correctnessCoefficient: ev.coefficient,
        score: ev.coefficient * maxScore,
        maxScore,
        timeSpentSec: p.timeSpentSec || 0,
      },
    });
    const prev = await prisma.topicResult.findUnique({
      where: {
        sessionId_topicId: { sessionId: id, topicId: question.topicId },
      },
    });
    const mastery = updateMastery(
      prev?.masteryScore ?? 0.5,
      ev.isCorrect,
      question.difficulty,
    );
    const totalScore = (prev?.score ?? 0) + ans.score;
    const totalMaxScore = (prev?.maxScore ?? 0) + ans.maxScore;
    const totalPercent = totalMaxScore ? (totalScore / totalMaxScore) * 100 : 0;
    await prisma.topicResult.upsert({
      where: {
        sessionId_topicId: { sessionId: id, topicId: question.topicId },
      },
      create: {
        sessionId: id,
        topicId: question.topicId,
        score: ans.score,
        maxScore: ans.maxScore,
        percent: ans.maxScore ? (ans.score / ans.maxScore) * 100 : 0,
        masteryScore: mastery,
      },
      update: {
        score: totalScore,
        maxScore: totalMaxScore,
        percent: totalPercent,
        masteryScore: mastery,
      },
    });
    const s = await prisma.testSession.findUniqueOrThrow({
      where: { id },
      include: {
        test: { include: { topics: { include: { questions: true } } } },
        answers: { include: { question: { include: { topic: true } } } },
        topicResults: true,
      },
    });
    const nextQuestion = chooseNextQuestion({
      topics: s.test.topics,
      answers: s.answers,
      topicResults: s.topicResults,
    });
    return Response.json({ answer: ans, nextQuestion });
  } catch (e) {
    return authError(e);
  }
}
