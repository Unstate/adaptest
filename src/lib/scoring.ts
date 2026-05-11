import {
  QuestionType,
  type AnswerOption,
  type CandidateAnswer,
  type Question,
  type SuspiciousEvent,
  type Topic,
} from "@prisma/client";
export function evaluateAnswer(
  question: Question & { options: AnswerOption[] },
  payload: { selectedOptionIds?: string[]; answerText?: string },
) {
  if (question.type === QuestionType.SINGLE_CHOICE) {
    const correct = question.options.find((o) => o.isCorrect)?.id;
    const ok = !!correct && payload.selectedOptionIds?.[0] === correct;
    return { isCorrect: ok, coefficient: ok ? 1 : 0, markedForReview: false };
  }
  if (question.type === QuestionType.MULTIPLE_CHOICE) {
    const a = [...(payload.selectedOptionIds || [])].sort().join(",");
    const b = question.options
      .filter((o) => o.isCorrect)
      .map((o) => o.id)
      .sort()
      .join(",");
    const ok = a.length > 0 && a === b;
    return { isCorrect: ok, coefficient: ok ? 1 : 0, markedForReview: false };
  }
  const keywords = Array.isArray(question.keywords)
    ? question.keywords.map(String)
    : [];
  if (!keywords.length)
    return { isCorrect: false, coefficient: 0, markedForReview: true };
  const text = (payload.answerText || "").toLowerCase();
  const found = keywords.filter((k) => text.includes(k.toLowerCase())).length;
  const coefficient = found / keywords.length;
  return { isCorrect: coefficient >= 0.7, coefficient, markedForReview: false };
}
export function levelByPercent(percent: number) {
  if (percent < 40) return "Junior-";
  if (percent < 60) return "Junior";
  if (percent < 80) return "Middle";
  return "Senior";
}
export function recommendation(percent: number, suspicious: number) {
  if (percent >= 70 && suspicious <= 2)
    return "Рекомендован к дальнейшему рассмотрению";
  if (percent >= 70)
    return "Рекомендован с дополнительной проверкой достоверности результата";
  return "Не рекомендован без дополнительного технического интервью";
}
export function calculateResult(
  answers: (CandidateAnswer & { question: Question & { topic: Topic } })[],
  events: SuspiciousEvent[],
) {
  const totalScore = answers.reduce((s, a) => s + a.score, 0);
  const maxScore = answers.reduce((s, a) => s + a.maxScore, 0);
  const totalPercent = maxScore ? Math.round((totalScore / maxScore) * 100) : 0;
  const map = new Map<
    string,
    { topic: Topic; score: number; max: number; mastery: number }
  >();
  for (const a of answers) {
    const row = map.get(a.question.topicId) || {
      topic: a.question.topic,
      score: 0,
      max: 0,
      mastery: 0.5,
    };
    row.score += a.score;
    row.max += a.maxScore;
    row.mastery = Math.max(
      0,
      Math.min(
        1,
        row.mastery +
          ((a.isCorrect ? 0.15 : -0.15) * a.question.difficulty) / 3,
      ),
    );
    map.set(a.question.topicId, row);
  }
  const topics = [...map.values()].map((r) => ({
    topicId: r.topic.id,
    title: r.topic.title,
    score: r.score,
    maxScore: r.max,
    percent: r.max ? Math.round((r.score / r.max) * 100) : 0,
    masteryScore: r.mastery,
  }));
  return {
    totalScore,
    maxScore,
    totalPercent,
    calculatedLevel: levelByPercent(totalPercent),
    strengths: topics.filter((t) => t.percent >= 75).map((t) => t.title),
    weaknesses: topics.filter((t) => t.percent < 60).map((t) => t.title),
    recommendation: recommendation(totalPercent, events.length),
    suspiciousEventsCount: events.length,
    topics,
  };
}
