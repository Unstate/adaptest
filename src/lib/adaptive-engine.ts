import type {
  AnswerDiagnosticProfile,
  CandidateAnswer,
  Question,
  QuestionRubric,
  Topic,
  TopicResult,
} from "@prisma/client";

type TopicWithQuestions = Topic & {
  questions: (Question & { rubric?: QuestionRubric | null })[];
};
type AnswerWithQuestion = CandidateAnswer & {
  question: Question & { topic: Topic; rubric?: QuestionRubric | null };
  diagnosticProfile?: AnswerDiagnosticProfile | null;
};
type FollowupRule = {
  elementId?: string;
  elementText?: string;
  gap?: string;
  gapText?: string;
  errorId?: string;
  errorText?: string;
  followupQuestionId?: string;
  questionId?: string;
};

export type AdaptiveChoice = {
  question: Question;
  reason: string;
  topicMasteryValue?: number;
  detectedGap?: string;
};

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function itemText(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "object" && value) {
    const row = value as { text?: string; label?: string; id?: string };
    return String(row.text ?? row.label ?? row.id ?? "").trim();
  }
  return "";
}

function sameText(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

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

function findQuestionById(topics: TopicWithQuestions[], id: string) {
  return topics.flatMap((topic) => topic.questions).find((q) => q.id === id);
}

function chooseFollowupQuestion(input: {
  topics: TopicWithQuestions[];
  answers: AnswerWithQuestion[];
}) {
  const last = input.answers.at(-1);
  if (!last?.diagnosticProfile || !last.question.rubric) return null;

  const asked = new Set(input.answers.map((answer) => answer.questionId));
  const gaps = asArray<unknown>(last.diagnosticProfile.detectedGaps)
    .map(itemText)
    .filter(Boolean);
  if (!gaps.length) return null;

  const rules = asArray<FollowupRule>(last.question.rubric.followupRules);
  for (const gap of gaps) {
    const rule = rules.find((item) =>
      [item.elementText, item.gap, item.gapText, item.errorText]
        .filter(Boolean)
        .some((value) => sameText(String(value), gap)),
    );
    const followupId = rule?.followupQuestionId ?? rule?.questionId;
    if (!followupId || asked.has(followupId)) continue;
    const question = findQuestionById(input.topics, followupId);
    if (!question?.isActive) continue;
    const isErrorRule = Boolean(rule?.errorId || rule?.errorText);
    return {
      question,
      reason: isErrorRule
        ? "Выбран уточняющий вопрос по выявленной типовой ошибке"
        : "Выбран уточняющий вопрос по нераскрытому обязательному элементу",
      detectedGap: gap,
    };
  }

  return null;
}

export function chooseNextQuestion(input: {
  topics: TopicWithQuestions[];
  answers: AnswerWithQuestion[];
  topicResults: TopicResult[];
  maxQuestions?: number;
  minQuestions?: number;
}): AdaptiveChoice | null {
  const max = input.maxQuestions ?? 10;
  if (input.answers.length >= max) return null;

  const followup = chooseFollowupQuestion(input);
  if (followup) return followup;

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
  const topicAnswerCount = counts.get(topic.id) || 0;
  const coveringRequiredTopic = topic.isRequired && topicAnswerCount < 2;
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
  const candidates = topic.questions
    .filter((q) => q.isActive && !asked.has(q.id))
    .sort(
      (a, b) =>
        a.difficulty - b.difficulty ||
        a.createdAt.getTime() - b.createdAt.getTime(),
    );
  const exact = coveringRequiredTopic
    ? candidates[0]
    : candidates.find((q) => targets.includes(q.difficulty));
  const question =
    exact ??
    candidates.sort(
      (a, b) =>
        Math.abs(a.difficulty - targets[0]) -
        Math.abs(b.difficulty - targets[0]),
    )[0] ??
    null;
  if (!question) return null;

  const reason =
    coveringRequiredTopic
      ? "Выбран вопрос для проверки обязательной темы"
      : last?.isCorrect && question.difficulty > last.question.difficulty
        ? "Выбран вопрос повышенной сложности после правильного ответа"
        : "Выбран вопрос по текущей оценке владения темой";

  return { question, reason, topicMasteryValue: mastery };
}
