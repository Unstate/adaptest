"use client";

import { useState } from "react";
import { Edit3, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { labelValue } from "@/lib/labels";

type QuestionData = {
  id: string;
  text: string;
  type: string;
  difficulty: number;
  weight: number;
  timeLimitSec: number;
  referenceAnswer?: string | null;
  keywords?: unknown;
  rubric?: {
    keyConcepts?: unknown;
    requiredElements?: unknown;
    acceptedPhrasings?: unknown;
    commonErrors?: unknown;
    followupRules?: unknown;
    minCompleteness?: number;
    requiresExpertReview?: boolean;
    version?: number;
  } | null;
  isActive?: boolean;
  options: Array<{ id: string; text: string; isCorrect: boolean }>;
};

type TopicData = {
  id: string;
  title: string;
  description: string | null;
  order: number;
  isRequired: boolean;
  questions: QuestionData[];
};

type TestData = {
  id: string;
  title: string;
  description: string | null;
  specialization: string;
  targetLevel: string;
  isActive: boolean;
  topics: TopicData[];
};

async function parseApiError(response: Response, fallback: string) {
  if (response.status === 403) {
    return "Недостаточно прав для выполнения действия";
  }
  if (response.status === 401) {
    return "Сессия истекла. Войдите в систему заново";
  }
  const body = await response.json().catch(() => null);
  return body?.detail || body?.error || fallback;
}

export function TestEditor({
  initialTest,
  canEdit = true,
}: {
  initialTest: TestData;
  canEdit?: boolean;
}) {
  const [test, setTest] = useState(initialTest);
  const [saving, setSaving] = useState(false);
  const [creatingTopic, setCreatingTopic] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [savingTopicId, setSavingTopicId] = useState<string | null>(null);
  const [deletingTopicId, setDeletingTopicId] = useState<string | null>(null);
  const [creatingQuestion, setCreatingQuestion] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null,
  );
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(
    null,
  );
  const [questionTypes, setQuestionTypes] = useState<Record<string, string>>(
    {},
  );
  const [toast, setToast] = useState<ToastState>(null);
  const [formErrors, setFormErrors] = useState<
    Record<string, Record<string, string>>
  >({});

  function setScopeErrors(scope: string, errors: Record<string, string>) {
    setFormErrors((current) => ({ ...current, [scope]: errors }));
  }

  function clearScopeFieldError(scope: string, field: string) {
    setFormErrors((current) => {
      if (!current[scope]?.[field]) return current;
      const nextScope = { ...current[scope] };
      delete nextScope[field];
      return { ...current, [scope]: nextScope };
    });
  }

  function clearScope(scope: string) {
    setFormErrors((current) => {
      if (!current[scope]) return current;
      const next = { ...current };
      delete next[scope];
      return next;
    });
  }

  function fieldError(scope: string, field: string) {
    return formErrors[scope]?.[field];
  }

  async function saveTest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const rawData = Object.fromEntries(
      new FormData(event.currentTarget).entries(),
    );
    const data = {
      title: String(rawData.title ?? ""),
      description: String(rawData.description ?? ""),
      specialization: String(rawData.specialization ?? ""),
      targetLevel: String(rawData.targetLevel ?? ""),
      isActive: rawData.isActive === "on",
    };

    try {
      const response = await fetch(`/api/tests/${test.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Не удалось сохранить тест"),
        );
      }
      setTest((current) => ({ ...current, ...(data as Partial<TestData>) }));
      setToast({ type: "success", message: "Тест сохранен" });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка сохранения теста",
      });
    } finally {
      setSaving(false);
    }
  }

  async function createTopic(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const scope = "topic-create";
    const { payload, errors } = buildTopicPayload(form);
    setScopeErrors(scope, errors);
    if (Object.keys(errors).length > 0) {
      setToast({ type: "error", message: "Проверьте поля формы темы" });
      return;
    }
    setCreatingTopic(true);
    try {
      const response = await fetch("/api/topics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...payload,
          testId: test.id,
          order: test.topics.length + 1,
          isRequired: true,
        }),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Не удалось создать тему"),
        );
      }
      const topic = await response.json();
      setTest((current) => ({
        ...current,
        topics: [...current.topics, { ...topic, questions: [] }],
      }));
      form.reset();
      clearScope(scope);
      setToast({ type: "success", message: "Тема добавлена" });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка создания темы",
      });
    } finally {
      setCreatingTopic(false);
    }
  }

  async function saveTopic(
    event: React.FormEvent<HTMLFormElement>,
    topicId: string,
  ) {
    event.preventDefault();
    const scope = `topic-edit-${topicId}`;
    const { payload, errors } = buildTopicPayload(event.currentTarget, {
      withOrder: true,
    });
    setScopeErrors(scope, errors);
    if (Object.keys(errors).length > 0) {
      setToast({ type: "error", message: "Проверьте поля формы темы" });
      return;
    }
    setSavingTopicId(topicId);
    try {
      const response = await fetch(`/api/topics/${topicId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Ошибка сохранения темы"),
        );
      }
      const topic = await response.json();
      setTest((current) => ({
        ...current,
        topics: current.topics
          .map((item) =>
            item.id === topicId
              ? { ...item, ...topic, questions: item.questions }
              : item,
          )
          .sort((a, b) => a.order - b.order),
      }));
      setEditingTopicId(null);
      clearScope(scope);
      setToast({ type: "success", message: "Тема сохранена" });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка сохранения темы",
      });
    } finally {
      setSavingTopicId(null);
    }
  }

  async function deleteTopic(topicId: string) {
    if (
      !confirm(
        "Удалить тему? Если тема уже используется в результатах, система сохранит данные и покажет ошибку.",
      )
    ) {
      return;
    }
    setDeletingTopicId(topicId);
    try {
      const response = await fetch(`/api/topics/${topicId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(await parseApiError(response, "Ошибка удаления темы"));
      }
      setTest((current) => ({
        ...current,
        topics: current.topics.filter((topic) => topic.id !== topicId),
      }));
      setToast({ type: "success", message: "Тема удалена" });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка удаления темы",
      });
    } finally {
      setDeletingTopicId(null);
    }
  }

  async function createQuestion(
    event: React.FormEvent<HTMLFormElement>,
    topicId: string,
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    const scope = `question-create-${topicId}`;
    const { payload, errors } = buildQuestionPayload(form, topicId);
    setScopeErrors(scope, errors);
    if (Object.keys(errors).length > 0) {
      setToast({ type: "error", message: "Проверьте поля формы вопроса" });
      return;
    }
    setCreatingQuestion(topicId);
    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Не удалось создать вопрос"),
        );
      }
      const question = await response.json();
      setTest((current) => ({
        ...current,
        topics: current.topics.map((topic) =>
          topic.id === topicId
            ? { ...topic, questions: [...topic.questions, question] }
            : topic,
        ),
      }));
      form.reset();
      clearScope(scope);
      setToast({ type: "success", message: "Вопрос добавлен" });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка создания вопроса",
      });
    } finally {
      setCreatingQuestion(null);
    }
  }

  function buildQuestionPayload(form: HTMLFormElement, topicId?: string) {
    const data = Object.fromEntries(new FormData(form).entries());
    const type = String(data.type ?? "SINGLE_CHOICE");
    const text = String(data.text ?? "").trim();
    const referenceAnswer = String(data.referenceAnswer ?? "").trim();
    const optionTexts = String(data.options ?? "")
      .split("\n")
      .map((value) => value.trim())
      .filter(Boolean);
    const correctRaw = String(data.correctIndexes ?? data.correctIndex ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const correctNumbers = correctRaw.map((value) => Number(value));
    const keywords = String(data.keywords ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const difficultyRaw = Number(data.difficulty);
    const weightRaw = Number(data.weight);
    const timeLimitRaw = Number(data.timeLimitSec);
    const parseRubricArray = (field: string, fallback: unknown[] = []) => {
      const raw = String(data[field] ?? "").trim();
      if (!raw) return { value: fallback };
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          return { value: fallback, error: "Укажите JSON-массив" };
        }
        return { value: parsed };
      } catch {
        return { value: fallback, error: "Некорректный JSON" };
      }
    };
    const keyConcepts = parseRubricArray("rubricKeyConcepts");
    const requiredElements = parseRubricArray("rubricRequiredElements");
    const acceptedPhrasings = parseRubricArray("rubricAcceptedPhrasings");
    const commonErrors = parseRubricArray("rubricCommonErrors");
    const followupRules = parseRubricArray("rubricFollowupRules");
    const minCompletenessRaw = Number(data.rubricMinCompleteness ?? 0.7);

    const errors: Record<string, string> = {};
    if (text.length < 3) {
      errors.text = "Текст вопроса: минимум 3 символа";
    } else if (text.length > 500) {
      errors.text = "Текст вопроса: максимум 500 символов";
    }
    if (
      !Number.isFinite(difficultyRaw) ||
      difficultyRaw < 1 ||
      difficultyRaw > 5 ||
      !Number.isInteger(difficultyRaw)
    ) {
      errors.difficulty = "Сложность: целое число от 1 до 5";
    }
    if (!Number.isFinite(weightRaw) || weightRaw < 0.1 || weightRaw > 5) {
      errors.weight = "Вес: число от 0.1 до 5";
    }
    if (!Number.isFinite(timeLimitRaw) || timeLimitRaw < 10) {
      errors.timeLimitSec = "Время ответа: минимум 10 секунд";
    }
    if (type === "TEXT") {
      if (referenceAnswer.length < 3) {
        errors.referenceAnswer = "Эталонный ответ: минимум 3 символа";
      }
      for (const [field, result] of Object.entries({
        rubricKeyConcepts: keyConcepts,
        rubricRequiredElements: requiredElements,
        rubricAcceptedPhrasings: acceptedPhrasings,
        rubricCommonErrors: commonErrors,
        rubricFollowupRules: followupRules,
      })) {
        if (result.error) errors[field] = result.error;
      }
      if (
        !Number.isFinite(minCompletenessRaw) ||
        minCompletenessRaw < 0 ||
        minCompletenessRaw > 1
      ) {
        errors.rubricMinCompleteness = "Минимальная полнота: число от 0 до 1";
      }
    } else {
      if (optionTexts.length < 2) {
        errors.options = "Варианты ответа: минимум 2 непустых варианта";
      } else if (optionTexts.length > 10) {
        errors.options = "Варианты ответа: максимум 10 вариантов";
      }
      if (
        correctNumbers.length === 0 ||
        correctNumbers.some((value) => !Number.isFinite(value))
      ) {
        errors.correctIndexes =
          "Укажите номер правильного варианта (например, 1 или 1,3)";
      } else if (
        correctNumbers.some(
          (value) =>
            !Number.isInteger(value) || value < 1 || value > optionTexts.length,
        )
      ) {
        errors.correctIndexes =
          optionTexts.length > 0
            ? `Номера должны быть от 1 до ${optionTexts.length}`
            : "Сначала укажите варианты ответа";
      } else if (type === "SINGLE_CHOICE" && correctNumbers.length > 1) {
        errors.correctIndexes = "Для одного варианта укажите только один номер";
      } else if (new Set(correctNumbers).size !== correctNumbers.length) {
        errors.correctIndexes =
          "Номера правильных вариантов не должны повторяться";
      }
    }

    const correctIndexes = correctNumbers.map((value) => value - 1);
    const payload = {
      ...(topicId ? { topicId } : {}),
      text,
      type,
      difficulty: Math.min(5, Math.max(1, Math.round(difficultyRaw) || 1)),
      weight: Math.min(5, Math.max(0.1, weightRaw || 1)),
      timeLimitSec: Math.max(10, Math.round(timeLimitRaw) || 60),
      referenceAnswer: type === "TEXT" ? referenceAnswer || null : null,
      keywords,
      rubric:
        type === "TEXT"
          ? {
              keyConcepts: keyConcepts.value,
              requiredElements: requiredElements.value,
              acceptedPhrasings: acceptedPhrasings.value,
              commonErrors: commonErrors.value,
              followupRules: followupRules.value,
              minCompleteness: Number.isFinite(minCompletenessRaw)
                ? minCompletenessRaw
                : 0.7,
              requiresExpertReview: data.rubricRequiresExpertReview === "on",
            }
          : undefined,
      isActive: "isActive" in data ? data.isActive === "on" : true,
      options:
        type === "TEXT"
          ? []
          : optionTexts.map((value, index) => ({
              text: value,
              isCorrect: correctIndexes.includes(index),
            })),
    };
    return { payload, errors };
  }

  function buildTopicPayload(
    form: HTMLFormElement,
    options?: { withOrder?: boolean },
  ) {
    const data = Object.fromEntries(new FormData(form).entries());
    const title = String(data.title ?? "").trim();
    const description = String(data.description ?? "").trim();
    const orderRaw = Number(data.order ?? 1);
    const errors: Record<string, string> = {};
    if (title.length < 3) {
      errors.title = "Название темы: минимум 3 символа";
    } else if (title.length > 100) {
      errors.title = "Название темы: максимум 100 символов";
    }
    if (description.length > 500) {
      errors.description = "Описание темы: максимум 500 символов";
    }
    if (
      options?.withOrder &&
      (!Number.isFinite(orderRaw) ||
        !Number.isInteger(orderRaw) ||
        orderRaw < 1)
    ) {
      errors.order = "Порядок: целое число от 1";
    }
    const payload: {
      title: string;
      description: string;
      order?: number;
      isRequired?: boolean;
    } = {
      title,
      description,
    };
    if (options?.withOrder) {
      payload.order = Math.max(1, Math.round(orderRaw) || 1);
      payload.isRequired = data.isRequired === "on";
    }
    return { payload, errors };
  }

  function questionTypeKey(scope: string, fallback: string) {
    return questionTypes[scope] ?? fallback;
  }

  async function saveQuestion(
    event: React.FormEvent<HTMLFormElement>,
    topicId: string,
    questionId: string,
  ) {
    event.preventDefault();
    const scope = `question-edit-${questionId}`;
    const { payload, errors } = buildQuestionPayload(event.currentTarget);
    setScopeErrors(scope, errors);
    if (Object.keys(errors).length > 0) {
      setToast({ type: "error", message: "Проверьте поля формы вопроса" });
      return;
    }
    setSavingQuestionId(questionId);
    try {
      const response = await fetch(`/api/questions/${questionId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Не удалось сохранить вопрос"),
        );
      }
      const question = await response.json();
      replaceQuestion(topicId, questionId, question);
      setEditingQuestionId(null);
      clearScope(scope);
      setToast({ type: "success", message: "Вопрос сохранен" });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка сохранения вопроса",
      });
    } finally {
      setSavingQuestionId(null);
    }
  }

  async function deactivateQuestion(topicId: string, questionId: string) {
    if (
      !confirm(
        "Деактивировать вопрос? Он останется в старых результатах, но не будет выдаваться в новых прохождениях.",
      )
    ) {
      return;
    }
    setDeletingQuestionId(questionId);
    try {
      const response = await fetch(`/api/questions/${questionId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Ошибка удаления вопроса"),
        );
      }
      const question = await response.json();
      replaceQuestion(topicId, questionId, question);
      setToast({ type: "success", message: "Вопрос деактивирован" });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка удаления вопроса",
      });
    } finally {
      setDeletingQuestionId(null);
    }
  }

  function replaceQuestion(
    topicId: string,
    questionId: string,
    question: QuestionData,
  ) {
    setTest((current) => ({
      ...current,
      topics: current.topics.map((topic) =>
        topic.id === topicId
          ? {
              ...topic,
              questions: topic.questions.map((item) =>
                item.id === questionId ? question : item,
              ),
            }
          : topic,
      ),
    }));
  }

  function questionKeywords(question: QuestionData) {
    return Array.isArray(question.keywords) ? question.keywords.join(", ") : "";
  }

  function rubricJson(
    question: QuestionData,
    field: keyof NonNullable<QuestionData["rubric"]>,
  ) {
    const value = question.rubric?.[field];
    return JSON.stringify(Array.isArray(value) ? value : [], null, 2);
  }

  const emptyRubricExamples = {
    keyConcepts:
      '[{"id":"concept-1","text":"ключевое понятие","weight":1,"synonyms":["синоним"]}]',
    requiredElements:
      '[{"id":"element-1","text":"обязательный смысловой элемент","synonyms":["допустимое выражение"]}]',
    acceptedPhrasings: '[{"text":"допустимая формулировка ответа"}]',
    commonErrors:
      '[{"id":"error-1","text":"типовая ошибка","severity":"high"}]',
    followupRules:
      '[{"elementText":"обязательный смысловой элемент","followupQuestionId":"id-уточняющего-вопроса"}]',
  };

  function correctIndexes(question: QuestionData) {
    return question.options
      .map((option, index) => (option.isCorrect ? index + 1 : null))
      .filter((index) => index !== null)
      .join(", ");
  }

  return (
    <div className="space-y-4">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {canEdit ? (
        <>
          <form
            onSubmit={saveTest}
            className="card grid items-end gap-3 p-4 md:grid-cols-2"
          >
            <input className="input" name="title" defaultValue={test.title} />
            <input
              className="input"
              name="specialization"
              defaultValue={test.specialization}
            />
            <select
              className="input"
              name="targetLevel"
              defaultValue={test.targetLevel}
            >
              {["JUNIOR", "MIDDLE", "SENIOR"].map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input
                name="isActive"
                type="checkbox"
                defaultChecked={test.isActive}
              />
              Активен
            </label>
            <textarea
              className="input md:col-span-2"
              name="description"
              defaultValue={test.description ?? ""}
              placeholder="Описание теста"
            />
            <button className="btn" disabled={saving} type="submit">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Сохранить тест
            </button>
          </form>

          <section className="card p-4">
            <h2 className="mb-3 font-semibold">Форма создания темы</h2>
            <form
              onSubmit={createTopic}
              noValidate
              className="grid items-end gap-3 md:grid-cols-3"
            >
              <label className="flex flex-col gap-1 text-sm text-slate-600">
                <span>Название новой темы</span>
                <input
                  className="input"
                  name="title"
                  placeholder="Например, JavaScript"
                  aria-invalid={Boolean(fieldError("topic-create", "title"))}
                  onChange={() => clearScopeFieldError("topic-create", "title")}
                />
                <p className="field-error">
                  {fieldError("topic-create", "title")}
                </p>
              </label>
              <label className="flex flex-col gap-1 text-sm text-slate-600">
                <span>Описание темы</span>
                <input
                  className="input"
                  name="description"
                  placeholder="Краткое описание"
                  aria-invalid={Boolean(
                    fieldError("topic-create", "description"),
                  )}
                  onChange={() =>
                    clearScopeFieldError("topic-create", "description")
                  }
                />
                <p className="field-error">
                  {fieldError("topic-create", "description")}
                </p>
              </label>
              <button
                className="btn mb-5 self-end"
                disabled={creatingTopic}
                type="submit"
              >
                {creatingTopic ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Добавить тему
              </button>
            </form>
          </section>
        </>
      ) : (
        <div className="card p-4 text-sm text-slate-600">
          У вашей роли есть доступ к просмотру теста, но нет прав на
          редактирование вопросов и тем. Редактирование доступно только
          администраторам и экспертам.
        </div>
      )}

      {test.topics.map((topic) => (
        <section className="card p-4" key={topic.id}>
          {editingTopicId === topic.id ? (
            <form
              onSubmit={(event) => saveTopic(event, topic.id)}
              noValidate
              className="mb-4 grid gap-3 border-b pb-4 md:grid-cols-4"
            >
              <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-2">
                <span>Название темы</span>
                <input
                  className="input"
                  name="title"
                  defaultValue={topic.title}
                  aria-invalid={Boolean(
                    fieldError(`topic-edit-${topic.id}`, "title"),
                  )}
                  onChange={() =>
                    clearScopeFieldError(`topic-edit-${topic.id}`, "title")
                  }
                />
                <p className="field-error">
                  {fieldError(`topic-edit-${topic.id}`, "title")}
                </p>
              </label>
              <label className="flex flex-col gap-1 text-sm text-slate-600">
                <span>Порядок</span>
                <input
                  className="input"
                  name="order"
                  type="number"
                  min="1"
                  defaultValue={topic.order}
                  aria-invalid={Boolean(
                    fieldError(`topic-edit-${topic.id}`, "order"),
                  )}
                  onChange={() =>
                    clearScopeFieldError(`topic-edit-${topic.id}`, "order")
                  }
                />
                <p className="field-error">
                  {fieldError(`topic-edit-${topic.id}`, "order")}
                </p>
              </label>
              <label className="flex flex-col gap-1 text-sm text-slate-600">
                <span>Тип темы</span>
                <span className="flex h-10 items-center gap-2">
                  <input
                    name="isRequired"
                    type="checkbox"
                    defaultChecked={topic.isRequired}
                  />
                  Обязательная тема
                </span>
                <p className="field-error" />
              </label>
              <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-4">
                <span>Описание темы</span>
                <textarea
                  className="input"
                  name="description"
                  defaultValue={topic.description ?? ""}
                  aria-invalid={Boolean(
                    fieldError(`topic-edit-${topic.id}`, "description"),
                  )}
                  onChange={() =>
                    clearScopeFieldError(
                      `topic-edit-${topic.id}`,
                      "description",
                    )
                  }
                />
                <p className="field-error">
                  {fieldError(`topic-edit-${topic.id}`, "description")}
                </p>
              </label>
              <div className="flex flex-wrap gap-2 md:col-span-4">
                <button
                  className="btn"
                  disabled={savingTopicId === topic.id}
                  type="submit"
                >
                  {savingTopicId === topic.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Сохранить тему
                </button>
                <button
                  className="btn secondary"
                  onClick={() => setEditingTopicId(null)}
                  type="button"
                >
                  <X className="h-4 w-4" />
                  Отмена
                </button>
              </div>
            </form>
          ) : (
            <div className="mb-3 flex flex-col gap-3 border-b pb-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="font-semibold">
                  {topic.order}. {topic.title}
                </h2>
                {topic.description && (
                  <p className="text-sm text-slate-600">{topic.description}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge">
                  {topic.isRequired ? "Обязательная" : "Дополнительная"}
                </span>
                {canEdit && (
                  <>
                    <button
                      className="btn secondary"
                      onClick={() => setEditingTopicId(topic.id)}
                      type="button"
                    >
                      <Edit3 className="h-4 w-4" />
                      Изменить тему
                    </button>
                    <button
                      className="btn secondary"
                      disabled={deletingTopicId === topic.id}
                      onClick={() => deleteTopic(topic.id)}
                      type="button"
                    >
                      {deletingTopicId === topic.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      Удалить тему
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            {topic.questions.map((question) => (
              <div
                className={`rounded-md border p-3 text-sm ${
                  question.isActive === false ? "bg-slate-50 opacity-75" : ""
                }`}
                key={question.id}
              >
                {editingQuestionId === question.id ? (
                  <form
                    onSubmit={(event) =>
                      saveQuestion(event, topic.id, question.id)
                    }
                    noValidate
                    className="grid gap-3 md:grid-cols-3"
                  >
                    <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-3">
                      <span>Текст вопроса</span>
                      <textarea
                        className="input"
                        name="text"
                        defaultValue={question.text}
                        aria-invalid={Boolean(
                          fieldError(`question-edit-${question.id}`, "text"),
                        )}
                        onChange={() =>
                          clearScopeFieldError(
                            `question-edit-${question.id}`,
                            "text",
                          )
                        }
                      />
                      <p className="field-error">
                        {fieldError(`question-edit-${question.id}`, "text")}
                      </p>
                    </label>
                    <label className="flex flex-col gap-1 text-sm text-slate-600">
                      <span>Тип вопроса</span>
                      <select
                        className="input"
                        name="type"
                        defaultValue={question.type}
                        onChange={(event) => {
                          setQuestionTypes((current) => ({
                            ...current,
                            [`edit-${question.id}`]: event.target.value,
                          }));
                          clearScope(`question-edit-${question.id}`);
                        }}
                      >
                        <option value="SINGLE_CHOICE">Один вариант</option>
                        <option value="MULTIPLE_CHOICE">
                          Несколько вариантов
                        </option>
                        <option value="TEXT">Текстовый ответ</option>
                      </select>
                      <p className="field-error" />
                    </label>
                    <label className="flex flex-col gap-1 text-sm text-slate-600">
                      <span>Сложность (1-5)</span>
                      <input
                        className="input"
                        name="difficulty"
                        type="number"
                        min="1"
                        max="5"
                        defaultValue={question.difficulty}
                        aria-invalid={Boolean(
                          fieldError(
                            `question-edit-${question.id}`,
                            "difficulty",
                          ),
                        )}
                        onChange={() =>
                          clearScopeFieldError(
                            `question-edit-${question.id}`,
                            "difficulty",
                          )
                        }
                      />
                      <p className="field-error">
                        {fieldError(
                          `question-edit-${question.id}`,
                          "difficulty",
                        )}
                      </p>
                    </label>
                    <label className="flex flex-col gap-1 text-sm text-slate-600">
                      <span>Вес (0.1-5)</span>
                      <input
                        className="input"
                        name="weight"
                        type="number"
                        min="0.1"
                        max="5"
                        step="0.1"
                        defaultValue={question.weight}
                        aria-invalid={Boolean(
                          fieldError(`question-edit-${question.id}`, "weight"),
                        )}
                        onChange={() =>
                          clearScopeFieldError(
                            `question-edit-${question.id}`,
                            "weight",
                          )
                        }
                      />
                      <p className="field-error">
                        {fieldError(`question-edit-${question.id}`, "weight")}
                      </p>
                    </label>
                    <label className="flex flex-col gap-1 text-sm text-slate-600">
                      <span>Время ответа, сек.</span>
                      <input
                        className="input"
                        name="timeLimitSec"
                        type="number"
                        min="10"
                        defaultValue={question.timeLimitSec}
                        aria-invalid={Boolean(
                          fieldError(
                            `question-edit-${question.id}`,
                            "timeLimitSec",
                          ),
                        )}
                        onChange={() =>
                          clearScopeFieldError(
                            `question-edit-${question.id}`,
                            "timeLimitSec",
                          )
                        }
                      />
                      <p className="field-error">
                        {fieldError(
                          `question-edit-${question.id}`,
                          "timeLimitSec",
                        )}
                      </p>
                    </label>
                    {questionTypeKey(`edit-${question.id}`, question.type) !==
                      "TEXT" && (
                      <label className="flex flex-col gap-1 text-sm text-slate-600">
                        <span>Номера правильных вариантов</span>
                        <input
                          className="input"
                          name="correctIndexes"
                          defaultValue={correctIndexes(question)}
                          placeholder="1 или 1,3"
                          aria-invalid={Boolean(
                            fieldError(
                              `question-edit-${question.id}`,
                              "correctIndexes",
                            ),
                          )}
                          onChange={() =>
                            clearScopeFieldError(
                              `question-edit-${question.id}`,
                              "correctIndexes",
                            )
                          }
                        />
                        <p className="field-error">
                          {fieldError(
                            `question-edit-${question.id}`,
                            "correctIndexes",
                          )}
                        </p>
                      </label>
                    )}
                    {questionTypeKey(`edit-${question.id}`, question.type) ===
                      "TEXT" && (
                      <label className="flex flex-col gap-1 text-sm text-slate-600">
                        <span>Ключевые слова</span>
                        <input
                          className="input"
                          name="keywords"
                          defaultValue={questionKeywords(question)}
                          placeholder="Через запятую"
                        />
                        <p className="field-error" />
                      </label>
                    )}
                    <label className="flex flex-col gap-1 text-sm text-slate-600">
                      <span>Статус вопроса</span>
                      <span className="flex h-10 items-center gap-2">
                        <input
                          name="isActive"
                          type="checkbox"
                          defaultChecked={question.isActive ?? true}
                        />
                        Активен
                      </span>
                      <p className="field-error" />
                    </label>
                    {questionTypeKey(`edit-${question.id}`, question.type) !==
                      "TEXT" && (
                      <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-3">
                        <span>Варианты ответа (по одному в строке)</span>
                        <textarea
                          className="input"
                          name="options"
                          defaultValue={question.options
                            .map((option) => option.text)
                            .join("\n")}
                          placeholder="Например: хороший&#10;плохой"
                          aria-invalid={Boolean(
                            fieldError(
                              `question-edit-${question.id}`,
                              "options",
                            ),
                          )}
                          onChange={() =>
                            clearScopeFieldError(
                              `question-edit-${question.id}`,
                              "options",
                            )
                          }
                        />
                        <p className="field-error">
                          {fieldError(
                            `question-edit-${question.id}`,
                            "options",
                          )}
                        </p>
                      </label>
                    )}
                    {questionTypeKey(`edit-${question.id}`, question.type) ===
                      "TEXT" && (
                      <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-3">
                        <span>Эталонный ответ</span>
                        <textarea
                          className="input"
                          name="referenceAnswer"
                          defaultValue={question.referenceAnswer ?? ""}
                          aria-invalid={Boolean(
                            fieldError(
                              `question-edit-${question.id}`,
                              "referenceAnswer",
                            ),
                          )}
                          onChange={() =>
                            clearScopeFieldError(
                              `question-edit-${question.id}`,
                              "referenceAnswer",
                            )
                          }
                        />
                        <p className="field-error">
                          {fieldError(
                            `question-edit-${question.id}`,
                            "referenceAnswer",
                          )}
                        </p>
                      </label>
                    )}
                    {questionTypeKey(`edit-${question.id}`, question.type) ===
                      "TEXT" && (
                      <div className="rounded border border-blue-100 bg-blue-50 p-3 md:col-span-3">
                        <h4 className="mb-3 font-semibold text-blue-950">
                          Экспертная семантическая рубрика
                        </h4>
                        <div className="grid gap-3 md:grid-cols-2">
                          <label className="flex flex-col gap-1 text-sm text-slate-600">
                            <span>Ключевые понятия</span>
                            <textarea
                              className="input min-h-24 font-mono text-xs"
                              name="rubricKeyConcepts"
                              defaultValue={rubricJson(question, "keyConcepts")}
                              placeholder={emptyRubricExamples.keyConcepts}
                            />
                            <p className="field-error">
                              {fieldError(
                                `question-edit-${question.id}`,
                                "rubricKeyConcepts",
                              )}
                            </p>
                          </label>
                          <label className="flex flex-col gap-1 text-sm text-slate-600">
                            <span>Обязательные смысловые элементы</span>
                            <textarea
                              className="input min-h-24 font-mono text-xs"
                              name="rubricRequiredElements"
                              defaultValue={rubricJson(
                                question,
                                "requiredElements",
                              )}
                              placeholder={emptyRubricExamples.requiredElements}
                            />
                            <p className="field-error">
                              {fieldError(
                                `question-edit-${question.id}`,
                                "rubricRequiredElements",
                              )}
                            </p>
                          </label>
                          <label className="flex flex-col gap-1 text-sm text-slate-600">
                            <span>Допустимые формулировки</span>
                            <textarea
                              className="input min-h-24 font-mono text-xs"
                              name="rubricAcceptedPhrasings"
                              defaultValue={rubricJson(
                                question,
                                "acceptedPhrasings",
                              )}
                              placeholder={
                                emptyRubricExamples.acceptedPhrasings
                              }
                            />
                            <p className="field-error">
                              {fieldError(
                                `question-edit-${question.id}`,
                                "rubricAcceptedPhrasings",
                              )}
                            </p>
                          </label>
                          <label className="flex flex-col gap-1 text-sm text-slate-600">
                            <span>Типовые ошибки</span>
                            <textarea
                              className="input min-h-24 font-mono text-xs"
                              name="rubricCommonErrors"
                              defaultValue={rubricJson(
                                question,
                                "commonErrors",
                              )}
                              placeholder={emptyRubricExamples.commonErrors}
                            />
                            <p className="field-error">
                              {fieldError(
                                `question-edit-${question.id}`,
                                "rubricCommonErrors",
                              )}
                            </p>
                          </label>
                          <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-2">
                            <span>Связи с уточняющими вопросами</span>
                            <textarea
                              className="input min-h-24 font-mono text-xs"
                              name="rubricFollowupRules"
                              defaultValue={rubricJson(
                                question,
                                "followupRules",
                              )}
                              placeholder={emptyRubricExamples.followupRules}
                            />
                            <p className="field-error">
                              {fieldError(
                                `question-edit-${question.id}`,
                                "rubricFollowupRules",
                              )}
                            </p>
                          </label>
                          <label className="flex flex-col gap-1 text-sm text-slate-600">
                            <span>Минимальная полнота ответа</span>
                            <input
                              className="input"
                              name="rubricMinCompleteness"
                              type="number"
                              min="0"
                              max="1"
                              step="0.05"
                              defaultValue={
                                question.rubric?.minCompleteness ?? 0.7
                              }
                            />
                            <p className="field-error">
                              {fieldError(
                                `question-edit-${question.id}`,
                                "rubricMinCompleteness",
                              )}
                            </p>
                          </label>
                          <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input
                              name="rubricRequiresExpertReview"
                              type="checkbox"
                              defaultChecked={
                                question.rubric?.requiresExpertReview ?? false
                              }
                            />
                            Требует экспертной проверки
                          </label>
                        </div>
                      </div>
                    )}
                    <div className="flex gap-2 md:col-span-3">
                      <button
                        className="btn"
                        disabled={savingQuestionId === question.id}
                        type="submit"
                      >
                        {savingQuestionId === question.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Сохранить вопрос
                      </button>
                      <button
                        className="btn secondary"
                        onClick={() => setEditingQuestionId(null)}
                        type="button"
                      >
                        <X className="h-4 w-4" />
                        Отмена
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{question.text}</p>
                          {question.isActive === false && (
                            <span className="badge">Неактивен</span>
                          )}
                        </div>
                        <p className="text-slate-500">
                          {labelValue(question.type)} · сложность{" "}
                          {question.difficulty} · вес {question.weight} ·{" "}
                          {question.timeLimitSec} сек.
                        </p>
                      </div>
                      {canEdit && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="btn secondary"
                            onClick={() => setEditingQuestionId(question.id)}
                            type="button"
                          >
                            <Edit3 className="h-4 w-4" />
                            Изменить
                          </button>
                          <button
                            className="btn secondary"
                            disabled={
                              deletingQuestionId === question.id ||
                              question.isActive === false
                            }
                            onClick={() =>
                              deactivateQuestion(topic.id, question.id)
                            }
                            type="button"
                          >
                            {deletingQuestionId === question.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                            Деактивировать вопрос
                          </button>
                        </div>
                      )}
                    </div>
                    {question.options.length > 0 && (
                      <p className="mt-2 text-slate-500">
                        {question.options
                          .map(
                            (option) =>
                              `${option.isCorrect ? "✓ " : ""}${option.text}`,
                          )
                          .join(" | ")}
                      </p>
                    )}
                  </>
                )}
              </div>
            ))}
            {!topic.questions.length && (
              <p className="rounded-md border border-dashed p-3 text-sm text-slate-500">
                В этой теме пока нет вопросов.
              </p>
            )}
          </div>

          {canEdit && (
            <div className="mt-4 border-t pt-4">
              <h3 className="mb-3 font-semibold">Форма создания вопроса</h3>
              <form
                onSubmit={(event) => createQuestion(event, topic.id)}
                noValidate
                className="grid items-end gap-3 md:grid-cols-3"
              >
                <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-3">
                  <span>Текст вопроса</span>
                  <textarea
                    className="input"
                    name="text"
                    placeholder="Сформулируйте вопрос"
                    aria-invalid={Boolean(
                      fieldError(`question-create-${topic.id}`, "text"),
                    )}
                    onChange={() =>
                      clearScopeFieldError(
                        `question-create-${topic.id}`,
                        "text",
                      )
                    }
                  />
                  <p className="field-error">
                    {fieldError(`question-create-${topic.id}`, "text")}
                  </p>
                </label>
                <label className="flex flex-col gap-1 text-sm text-slate-600">
                  <span>Тип вопроса</span>
                  <select
                    className="input"
                    name="type"
                    defaultValue="SINGLE_CHOICE"
                    onChange={(event) => {
                      setQuestionTypes((current) => ({
                        ...current,
                        [`create-${topic.id}`]: event.target.value,
                      }));
                      clearScope(`question-create-${topic.id}`);
                    }}
                  >
                    <option value="SINGLE_CHOICE">Один вариант</option>
                    <option value="MULTIPLE_CHOICE">Несколько вариантов</option>
                    <option value="TEXT">Текстовый ответ</option>
                  </select>
                  <p className="field-error" />
                </label>
                <label className="flex flex-col gap-1 text-sm text-slate-600">
                  <span>Сложность (1-5)</span>
                  <input
                    className="input"
                    name="difficulty"
                    type="number"
                    min="1"
                    max="5"
                    placeholder="1-5"
                    aria-invalid={Boolean(
                      fieldError(`question-create-${topic.id}`, "difficulty"),
                    )}
                    onChange={() =>
                      clearScopeFieldError(
                        `question-create-${topic.id}`,
                        "difficulty",
                      )
                    }
                  />
                  <p className="field-error">
                    {fieldError(`question-create-${topic.id}`, "difficulty")}
                  </p>
                </label>
                <label className="flex flex-col gap-1 text-sm text-slate-600">
                  <span>Вес (0.1-5)</span>
                  <input
                    className="input"
                    name="weight"
                    type="number"
                    min="0.1"
                    max="5"
                    step="0.1"
                    placeholder="0.1-5"
                    aria-invalid={Boolean(
                      fieldError(`question-create-${topic.id}`, "weight"),
                    )}
                    onChange={() =>
                      clearScopeFieldError(
                        `question-create-${topic.id}`,
                        "weight",
                      )
                    }
                  />
                  <p className="field-error">
                    {fieldError(`question-create-${topic.id}`, "weight")}
                  </p>
                </label>
                <label className="flex flex-col gap-1 text-sm text-slate-600">
                  <span>Время ответа, сек. (от 10)</span>
                  <input
                    className="input"
                    name="timeLimitSec"
                    type="number"
                    min="10"
                    placeholder="например, 60"
                    aria-invalid={Boolean(
                      fieldError(`question-create-${topic.id}`, "timeLimitSec"),
                    )}
                    onChange={() =>
                      clearScopeFieldError(
                        `question-create-${topic.id}`,
                        "timeLimitSec",
                      )
                    }
                  />
                  <p className="field-error">
                    {fieldError(`question-create-${topic.id}`, "timeLimitSec")}
                  </p>
                </label>
                {questionTypeKey(`create-${topic.id}`, "SINGLE_CHOICE") !==
                  "TEXT" && (
                  <>
                    <label className="flex flex-col gap-1 text-sm text-slate-600">
                      <span>Номера правильных вариантов</span>
                      <input
                        className="input"
                        name="correctIndexes"
                        placeholder="1 или 1,3"
                        aria-invalid={Boolean(
                          fieldError(
                            `question-create-${topic.id}`,
                            "correctIndexes",
                          ),
                        )}
                        onChange={() =>
                          clearScopeFieldError(
                            `question-create-${topic.id}`,
                            "correctIndexes",
                          )
                        }
                      />
                      <p className="field-error">
                        {fieldError(
                          `question-create-${topic.id}`,
                          "correctIndexes",
                        )}
                      </p>
                    </label>
                    <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-3">
                      <span>Варианты ответа (по одному в строке)</span>
                      <textarea
                        className="input"
                        name="options"
                        placeholder="хороший&#10;плохой"
                        aria-invalid={Boolean(
                          fieldError(`question-create-${topic.id}`, "options"),
                        )}
                        onChange={() =>
                          clearScopeFieldError(
                            `question-create-${topic.id}`,
                            "options",
                          )
                        }
                      />
                      <p className="field-error">
                        {fieldError(`question-create-${topic.id}`, "options")}
                      </p>
                    </label>
                  </>
                )}
                {questionTypeKey(`create-${topic.id}`, "SINGLE_CHOICE") ===
                  "TEXT" && (
                  <>
                    <label className="flex flex-col gap-1 text-sm text-slate-600">
                      <span>Ключевые слова через запятую</span>
                      <input
                        className="input"
                        name="keywords"
                        placeholder="ключ1, ключ2"
                      />
                      <p className="field-error" />
                    </label>
                    <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-3">
                      <span>Эталонный ответ</span>
                      <textarea
                        className="input"
                        name="referenceAnswer"
                        placeholder="Ожидаемый текст ответа"
                        aria-invalid={Boolean(
                          fieldError(
                            `question-create-${topic.id}`,
                            "referenceAnswer",
                          ),
                        )}
                        onChange={() =>
                          clearScopeFieldError(
                            `question-create-${topic.id}`,
                            "referenceAnswer",
                          )
                        }
                      />
                      <p className="field-error">
                        {fieldError(
                          `question-create-${topic.id}`,
                          "referenceAnswer",
                        )}
                      </p>
                    </label>
                    <div className="rounded border border-blue-100 bg-blue-50 p-3 md:col-span-3">
                      <h4 className="mb-3 font-semibold text-blue-950">
                        Экспертная семантическая рубрика
                      </h4>
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="flex flex-col gap-1 text-sm text-slate-600">
                          <span>Ключевые понятия</span>
                          <textarea
                            className="input min-h-24 font-mono text-xs"
                            name="rubricKeyConcepts"
                            placeholder={emptyRubricExamples.keyConcepts}
                          />
                          <p className="field-error">
                            {fieldError(
                              `question-create-${topic.id}`,
                              "rubricKeyConcepts",
                            )}
                          </p>
                        </label>
                        <label className="flex flex-col gap-1 text-sm text-slate-600">
                          <span>Обязательные смысловые элементы</span>
                          <textarea
                            className="input min-h-24 font-mono text-xs"
                            name="rubricRequiredElements"
                            placeholder={emptyRubricExamples.requiredElements}
                          />
                          <p className="field-error">
                            {fieldError(
                              `question-create-${topic.id}`,
                              "rubricRequiredElements",
                            )}
                          </p>
                        </label>
                        <label className="flex flex-col gap-1 text-sm text-slate-600">
                          <span>Допустимые формулировки</span>
                          <textarea
                            className="input min-h-24 font-mono text-xs"
                            name="rubricAcceptedPhrasings"
                            placeholder={emptyRubricExamples.acceptedPhrasings}
                          />
                          <p className="field-error">
                            {fieldError(
                              `question-create-${topic.id}`,
                              "rubricAcceptedPhrasings",
                            )}
                          </p>
                        </label>
                        <label className="flex flex-col gap-1 text-sm text-slate-600">
                          <span>Типовые ошибки</span>
                          <textarea
                            className="input min-h-24 font-mono text-xs"
                            name="rubricCommonErrors"
                            placeholder={emptyRubricExamples.commonErrors}
                          />
                          <p className="field-error">
                            {fieldError(
                              `question-create-${topic.id}`,
                              "rubricCommonErrors",
                            )}
                          </p>
                        </label>
                        <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-2">
                          <span>Связи с уточняющими вопросами</span>
                          <textarea
                            className="input min-h-24 font-mono text-xs"
                            name="rubricFollowupRules"
                            placeholder={emptyRubricExamples.followupRules}
                          />
                          <p className="field-error">
                            {fieldError(
                              `question-create-${topic.id}`,
                              "rubricFollowupRules",
                            )}
                          </p>
                        </label>
                        <label className="flex flex-col gap-1 text-sm text-slate-600">
                          <span>Минимальная полнота ответа</span>
                          <input
                            className="input"
                            name="rubricMinCompleteness"
                            type="number"
                            min="0"
                            max="1"
                            step="0.05"
                            defaultValue="0.7"
                          />
                          <p className="field-error">
                            {fieldError(
                              `question-create-${topic.id}`,
                              "rubricMinCompleteness",
                            )}
                          </p>
                        </label>
                        <label className="flex items-center gap-2 text-sm text-slate-600">
                          <input
                            name="rubricRequiresExpertReview"
                            type="checkbox"
                          />
                          Требует экспертной проверки
                        </label>
                      </div>
                    </div>
                  </>
                )}
                <button
                  className="btn mb-5 self-end"
                  disabled={creatingQuestion === topic.id}
                  type="submit"
                >
                  {creatingQuestion === topic.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Добавить вопрос
                </button>
              </form>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
