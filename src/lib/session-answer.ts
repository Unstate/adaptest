import { QuestionType } from "@prisma/client";
import { chooseNextQuestion, updateMastery } from "@/lib/adaptive-engine";
import { prisma } from "@/lib/db";
import { calculateResult, evaluateAnswer } from "@/lib/scoring";

type AnswerPayload = {
  questionId: string;
  selectedOptionIds?: string[];
  answerText?: string;
  timeSpentSec?: number;
};

async function completeSession(sessionId: string) {
  const answers = await prisma.candidateAnswer.findMany({
    where: { sessionId },
    include: { question: { include: { topic: true } } },
  });
  const events = await prisma.suspiciousEvent.findMany({
    where: { sessionId },
  });
  const r = calculateResult(answers, events);
  await prisma.testResult.upsert({
    where: { sessionId },
    create: {
      sessionId,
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
  const session = await prisma.testSession.update({
    where: { id: sessionId },
    data: { status: "COMPLETED", completedAt: new Date() },
  });
  await prisma.candidate.update({
    where: { id: session.candidateId },
    data: { status: "TEST_COMPLETED" },
  });
  await prisma.auditLog.create({
    data: {
      sessionId,
      action: "TEST_COMPLETED",
      entityType: "TestSession",
      entityId: sessionId,
    },
  });
}

export async function selectAndRecordNextQuestion(
  sessionId: string,
  previousAnswerId?: string,
) {
  const session = await prisma.testSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: {
      test: {
        include: {
          topics: {
            include: {
              questions: { include: { options: true, rubric: true } },
            },
          },
        },
      },
      answers: {
        include: {
          diagnosticProfile: true,
          question: { include: { topic: true, rubric: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      topicResults: true,
    },
  });
  const choice = chooseNextQuestion({
    topics: session.test.topics,
    answers: session.answers,
    topicResults: session.topicResults,
  });
  if (!choice) return null;

  await prisma.adaptiveChoiceHistory.create({
    data: {
      sessionId,
      chosenQuestionId: choice.question.id,
      previousAnswerId,
      reason: choice.reason,
      topicMasteryValue: choice.topicMasteryValue,
      detectedGap: choice.detectedGap,
    },
  });

  return choice;
}

export async function processSessionAnswer(
  sessionId: string,
  payload: AnswerPayload,
) {
  const question = await prisma.question.findUniqueOrThrow({
    where: { id: payload.questionId },
    include: { options: true, topic: true, rubric: true },
  });
  const evaluated = evaluateAnswer(question, payload);
  const maxScore = question.weight * question.difficulty;
  const answer = await prisma.candidateAnswer.create({
    data: {
      sessionId,
      questionId: question.id,
      answerText: payload.answerText,
      selectedOptionIds: payload.selectedOptionIds || [],
      isCorrect: evaluated.isCorrect,
      correctnessCoefficient: evaluated.coefficient,
      score: evaluated.coefficient * maxScore,
      maxScore,
      timeSpentSec: payload.timeSpentSec || 0,
    },
  });

  if (question.type === QuestionType.TEXT && evaluated.diagnostic) {
    await prisma.answerDiagnosticProfile.create({
      data: {
        answerId: answer.id,
        revealedConcepts: evaluated.diagnostic.revealedConcepts,
        missingElements: evaluated.diagnostic.missingElements,
        detectedErrors: evaluated.diagnostic.detectedErrors,
        detectedGaps: evaluated.diagnostic.detectedGaps,
        completenessScore: evaluated.diagnostic.completenessScore,
        needsExpertReview: evaluated.diagnostic.needsExpertReview,
        summary: evaluated.diagnostic.summary,
      },
    });
  }

  const prev = await prisma.topicResult.findUnique({
    where: {
      sessionId_topicId: { sessionId, topicId: question.topicId },
    },
  });
  const mastery = updateMastery(
    prev?.masteryScore ?? 0.5,
    evaluated.isCorrect,
    question.difficulty,
  );
  const totalScore = (prev?.score ?? 0) + answer.score;
  const totalMaxScore = (prev?.maxScore ?? 0) + answer.maxScore;
  const totalPercent = totalMaxScore ? (totalScore / totalMaxScore) * 100 : 0;
  await prisma.topicResult.upsert({
    where: {
      sessionId_topicId: { sessionId, topicId: question.topicId },
    },
    create: {
      sessionId,
      topicId: question.topicId,
      score: answer.score,
      maxScore: answer.maxScore,
      percent: answer.maxScore ? (answer.score / answer.maxScore) * 100 : 0,
      masteryScore: mastery,
    },
    update: {
      score: totalScore,
      maxScore: totalMaxScore,
      percent: totalPercent,
      masteryScore: mastery,
    },
  });

  const choice = await selectAndRecordNextQuestion(sessionId, answer.id);
  if (!choice) {
    await completeSession(sessionId);
  }

  return {
    answer,
    diagnostic: evaluated.diagnostic ?? null,
    nextQuestion: choice?.question ?? null,
    choiceReason: choice?.reason ?? null,
    completed: !choice,
  };
}
