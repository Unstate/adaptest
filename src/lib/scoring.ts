import {
  QuestionType,
  type AnswerOption,
  type CandidateAnswer,
  type Question,
  type QuestionRubric,
  type SuspiciousEvent,
  type Topic,
} from "@prisma/client";

type RubricItem = {
  id?: string;
  text?: string;
  label?: string;
  weight?: number;
  synonyms?: string[];
  phrasings?: string[];
  severity?: string;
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

export type AnswerDiagnostic = {
  revealedConcepts: RubricItem[];
  missingElements: RubricItem[];
  detectedErrors: RubricItem[];
  detectedGaps: string[];
  completenessScore: number;
  needsExpertReview: boolean;
  summary: string;
};

function asArray(value: unknown): RubricItem[] {
  return Array.isArray(value)
    ? value.map((item) =>
        typeof item === "string" ? { text: item } : (item as RubricItem),
      )
    : [];
}

function itemText(item: RubricItem) {
  return String(item.text ?? item.label ?? item.id ?? "").trim();
}

const stopWords = new Set([
  "и",
  "в",
  "во",
  "на",
  "по",
  "при",
  "для",
  "что",
  "это",
  "он",
  "она",
  "оно",
  "они",
  "быть",
  "свойство",
]);

function normalized(value: string) {
  return value.toLowerCase().replace(/ё/g, "е");
}

function normalizedForMatch(value: string) {
  return normalized(value)
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(value: string) {
  return normalizedForMatch(value)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !stopWords.has(token));
}

function wordStem(value: string) {
  return value.replace(
    /(ами|ями|ого|ему|ыми|ими|ый|ий|ой|ая|ое|ые|ие|ым|им|ом|ем|ам|ям|ах|ях|ов|ев|а|я|ы|и|у|ю|е|о)$/u,
    "",
  );
}

function tokenMatches(answerToken: string, termToken: string) {
  if (answerToken === termToken) return true;

  const answerStem = wordStem(answerToken);
  const termStem = wordStem(termToken);

  if (answerStem === termStem) return true;
  if (answerStem.length >= 5 && termStem.length >= 5) {
    return answerStem.includes(termStem) || termStem.includes(answerStem);
  }

  return false;
}

function hasTokenCoverage(answer: string, value: string) {
  const answerTokens = tokens(answer);
  const valueTokens = tokens(value);

  if (valueTokens.length < 3) return false;

  const matched = valueTokens.filter((valueToken) =>
    answerTokens.some((answerToken) => tokenMatches(answerToken, valueToken)),
  ).length;

  return matched / valueTokens.length >= 0.7;
}

function includesAny(answer: string, values: string[]) {
  const haystack = normalizedForMatch(answer);
  return values.some((value) => {
    const needle = normalizedForMatch(String(value || "").trim());
    return (
      needle.length > 0 &&
      (haystack.includes(needle) || hasTokenCoverage(answer, needle))
    );
  });
}

function termsFor(item: RubricItem) {
  return [
    itemText(item),
    ...(Array.isArray(item.synonyms) ? item.synonyms : []),
    ...(Array.isArray(item.phrasings) ? item.phrasings : []),
  ].filter(Boolean);
}

export function analyzeOpenAnswerByRubric(
  rubric: QuestionRubric,
  answerText: string,
): AnswerDiagnostic {
  const text = answerText || "";
  const keyConcepts = asArray(rubric.keyConcepts);
  const requiredElements = asArray(rubric.requiredElements);
  const acceptedPhrasings = asArray(rubric.acceptedPhrasings);
  const commonErrors = asArray(rubric.commonErrors);

  const revealedConcepts = keyConcepts.filter((item) =>
    includesAny(text, termsFor(item)),
  );
  const phrasingMatches = acceptedPhrasings.filter((item) =>
    includesAny(text, termsFor(item)),
  );
  const missingElements = requiredElements.filter(
    (item) => !includesAny(text, termsFor(item)),
  );
  const detectedErrors = commonErrors.filter((item) =>
    includesAny(text, termsFor(item)),
  );

  const conceptTotal = keyConcepts.reduce(
    (sum, item) => sum + (Number(item.weight) || 1),
    0,
  );
  const conceptScore = revealedConcepts.reduce(
    (sum, item) => sum + (Number(item.weight) || 1),
    0,
  );
  const requiredTotal = requiredElements.length || 1;
  const requiredScore = requiredElements.length - missingElements.length;
  const phrasingBonus = phrasingMatches.length > 0 ? 0.1 : 0;
  const errorPenalty = Math.min(0.3, detectedErrors.length * 0.12);
  const conceptPart = conceptTotal ? conceptScore / conceptTotal : 0;
  const requiredPart = requiredScore / requiredTotal;
  const completenessScore = Math.max(
    0,
    Math.min(
      1,
      conceptPart * 0.45 + requiredPart * 0.45 + phrasingBonus - errorPenalty,
    ),
  );
  const detectedGaps = [
    ...missingElements.map((item) => itemText(item)),
    ...detectedErrors.map((item) => itemText(item)),
  ].filter(Boolean);
  const needsExpertReview =
    rubric.requiresExpertReview ||
    completenessScore < rubric.minCompleteness ||
    detectedErrors.some((item) =>
      ["critical", "high", "критическая", "высокая"].includes(
        normalized(String(item.severity ?? "")),
      ),
    );

  return {
    revealedConcepts,
    missingElements,
    detectedErrors,
    detectedGaps,
    completenessScore,
    needsExpertReview,
    summary:
      detectedGaps.length > 0
        ? `Ответ раскрыт на ${Math.round(completenessScore * 100)}%. Требует уточнения: ${detectedGaps.join(", ")}.`
        : `Ответ раскрыт на ${Math.round(completenessScore * 100)}%. Ключевые элементы выявлены.`,
  };
}

export function fallbackKeywordDiagnostic(
  question: Question,
  answerText: string,
): AnswerDiagnostic {
  const keywords = Array.isArray(question.keywords)
    ? question.keywords.map(String)
    : [];
  const revealedConcepts = keywords
    .filter((keyword) => includesAny(answerText, [keyword]))
    .map((keyword) => ({ text: keyword }));
  const missingElements = keywords
    .filter((keyword) => !includesAny(answerText, [keyword]))
    .map((keyword) => ({ text: keyword }));
  const completenessScore = keywords.length
    ? revealedConcepts.length / keywords.length
    : 0;
  return {
    revealedConcepts,
    missingElements,
    detectedErrors: [],
    detectedGaps: missingElements.map((item) => itemText(item)),
    completenessScore,
    needsExpertReview: !keywords.length,
    summary: keywords.length
      ? `Проверка выполнена по ключевым словам: ${Math.round(completenessScore * 100)}%.`
      : "Для вопроса не задана экспертная рубрика или ключевые слова, требуется экспертная проверка.",
  };
}

export function evaluateAnswer(
  question: Question & {
    options: AnswerOption[];
    rubric?: QuestionRubric | null;
  },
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
  const diagnostic = question.rubric
    ? analyzeOpenAnswerByRubric(question.rubric, payload.answerText || "")
    : fallbackKeywordDiagnostic(question, payload.answerText || "");
  return {
    isCorrect: diagnostic.completenessScore >= 0.7,
    coefficient: diagnostic.completenessScore,
    markedForReview: diagnostic.needsExpertReview,
    diagnostic,
  };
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
