import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { tokenParam } from "@/lib/api";
import { evaluateAnswer, calculateResult } from "@/lib/scoring";
import { chooseNextQuestion, updateMastery } from "@/lib/adaptive-engine";
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  const token = await tokenParam(ctx);
  const p = await req.json();
  const s0 = await prisma.testSession.findUniqueOrThrow({ where: { token } });
  if (s0.status === "COMPLETED")
    return Response.json({ error: "Сессия завершена" }, { status: 409 });
  if (s0.status === "CANCELLED")
    return Response.json({ error: "Тест не пройден: вкладка была закрыта" }, { status: 409 });
  const question = await prisma.question.findUniqueOrThrow({
    where: { id: p.questionId },
    include: { options: true, topic: true },
  });
  const ev = evaluateAnswer(question, p);
  const maxScore = question.weight * question.difficulty;
  const ans = await prisma.candidateAnswer.create({
    data: {
      sessionId: s0.id,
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
      sessionId_topicId: { sessionId: s0.id, topicId: question.topicId },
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
      sessionId_topicId: { sessionId: s0.id, topicId: question.topicId },
    },
    create: {
      sessionId: s0.id,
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
    where: { id: s0.id },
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
  const nextQuestion = chooseNextQuestion({
    topics: s.test.topics,
    answers: s.answers,
    topicResults: s.topicResults,
  });
  if (!nextQuestion) {
    const answers = await prisma.candidateAnswer.findMany({
      where: { sessionId: s.id },
      include: { question: { include: { topic: true } } },
    });
    const events = await prisma.suspiciousEvent.findMany({
      where: { sessionId: s.id },
    });
    const r = calculateResult(answers, events);
    await prisma.testResult.upsert({
      where: { sessionId: s.id },
      create: {
        sessionId: s.id,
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
      where: { id: s.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    await prisma.candidate.update({
      where: { id: s.candidateId },
      data: { status: "TEST_COMPLETED" },
    });
    await prisma.auditLog.create({
      data: {
        sessionId: s.id,
        action: "TEST_COMPLETED",
        entityType: "TestSession",
        entityId: s.id,
      },
    });
  }
  return Response.json({ answer: ans, nextQuestion, completed: !nextQuestion });
}
