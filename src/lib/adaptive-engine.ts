import type {
  Question,
  Topic,
  CandidateAnswer,
  TopicResult,
} from "@prisma/client";
type TopicWithQuestions = Topic & { questions: Question[] };
type AnswerWithQuestion = CandidateAnswer & {
  question: Question & { topic: Topic };
};
export function updateMastery(
  current: number,
  correct: boolean,
  difficulty: number,
) {
  const delta = (0.15 * difficulty) / 3;
  return Math.max(0, Math.min(1, current + (correct ? delta : -delta)));
}
export function targetDifficulties(mastery: number) {
  if (mastery < 0.35) return [1, 2];
  if (mastery < 0.7) return [3];
  return [4, 5];
}
export function chooseNextQuestion(input: {
  topics: TopicWithQuestions[];
  answers: AnswerWithQuestion[];
  topicResults: TopicResult[];
  maxQuestions?: number;
  minQuestions?: number;
}) {
  const max = input.maxQuestions ?? 10;
  if (input.answers.length >= max) return null;
  const asked = new Set(input.answers.map((a) => a.questionId));
  const activeTopics = [...input.topics]
    .sort((a, b) => a.order - b.order)
    .filter((t) => t.questions.some((q) => q.isActive && !asked.has(q.id)));
  if (!activeTopics.length) return null;
  const counts = new Map<string, number>();
  input.answers.forEach((a) =>
    counts.set(a.question.topicId, (counts.get(a.question.topicId) || 0) + 1),
  );
  const requiredUncovered =
    activeTopics.find((t) => t.isRequired && (counts.get(t.id) || 0) < 2) ??
    activeTopics[0];
  const topic = requiredUncovered;
  const last = input.answers.at(-1);
  const stored = input.topicResults.find(
    (r) => r.topicId === topic.id,
  )?.masteryScore;
  const mastery =
    stored ??
    (last && last.question.topicId === topic.id
      ? updateMastery(0.5, last.isCorrect, last.question.difficulty)
      : 0.5);
  const targets =
    input.answers.length === 0 ? [2, 3] : targetDifficulties(mastery);
  const candidates = topic.questions.filter(
    (q) => q.isActive && !asked.has(q.id),
  ).sort((a, b) => a.difficulty - b.difficulty || a.createdAt.getTime() - b.createdAt.getTime());
  const exact = candidates.find((q) => targets.includes(q.difficulty));
  if (exact) return exact;
  return (
    candidates.sort(
      (a, b) =>
        Math.abs(a.difficulty - targets[0]) -
        Math.abs(b.difficulty - targets[0]),
    )[0] ?? null
  );
}
