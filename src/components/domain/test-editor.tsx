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
  const [toast, setToast] = useState<ToastState>(null);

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
        throw new Error(await parseApiError(response, "Не удалось сохранить тест"));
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
    setCreatingTopic(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/topics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...data,
          testId: test.id,
          order: test.topics.length + 1,
          isRequired: true,
        }),
      });
      if (!response.ok) {
        throw new Error(await parseApiError(response, "Не удалось создать тему"));
      }
      const topic = await response.json();
      setTest((current) => ({
        ...current,
        topics: [...current.topics, { ...topic, questions: [] }],
      }));
      form.reset();
      setToast({ type: "success", message: "Тема добавлена" });
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка создания темы",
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
    setSavingTopicId(topicId);
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());

    try {
      const response = await fetch(`/api/topics/${topicId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: String(data.title ?? ""),
          description: String(data.description ?? ""),
          order: Number(data.order ?? 1),
          isRequired: data.isRequired === "on",
        }),
      });
      if (!response.ok) {
        throw new Error(await parseApiError(response, "Ошибка сохранения темы"));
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
    if (!confirm("Удалить тему? Если тема уже используется в результатах, система сохранит данные и покажет ошибку.")) {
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
        message: error instanceof Error ? error.message : "Ошибка удаления темы",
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
    setCreatingQuestion(topicId);
    const form = event.currentTarget;
    const payload = questionPayloadFromForm(form, topicId);

    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(await parseApiError(response, "Не удалось создать вопрос"));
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

  function questionPayloadFromForm(form: HTMLFormElement, topicId?: string) {
    const data = Object.fromEntries(new FormData(form).entries());
    const correctIndexes = String(data.correctIndexes ?? data.correctIndex ?? "0")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value));
    const optionTexts = String(data.options ?? "")
      .split("\n")
      .map((value) => value.trim())
      .filter(Boolean);
    const type = String(data.type ?? "SINGLE_CHOICE");

    return {
      ...(topicId ? { topicId } : {}),
      text: String(data.text ?? ""),
      type,
      difficulty: Number(data.difficulty),
      weight: Number(data.weight),
      timeLimitSec: Number(data.timeLimitSec),
      referenceAnswer: data.referenceAnswer || null,
      keywords: String(data.keywords || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      isActive: "isActive" in data ? data.isActive === "on" : true,
      options:
        type === "TEXT"
          ? []
          : optionTexts.map((text, index) => ({
              text,
              isCorrect: correctIndexes.includes(index),
            })),
    };
  }

  async function saveQuestion(
    event: React.FormEvent<HTMLFormElement>,
    topicId: string,
    questionId: string,
  ) {
    event.preventDefault();
    setSavingQuestionId(questionId);
    const payload = questionPayloadFromForm(event.currentTarget);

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
    if (!confirm("Деактивировать вопрос? Он останется в старых результатах, но не будет выдаваться в новых прохождениях.")) {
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

  function correctIndexes(question: QuestionData) {
    return question.options
      .map((option, index) => (option.isCorrect ? index : null))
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

          <form
            onSubmit={createTopic}
            className="card grid items-end gap-3 p-4 md:grid-cols-3"
          >
            <input
              className="input"
              name="title"
              placeholder="Название новой темы"
              required
            />
            <input
              className="input"
              name="description"
              placeholder="Описание темы"
            />
            <button className="btn" disabled={creatingTopic} type="submit">
              {creatingTopic ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Добавить тему
            </button>
          </form>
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
              className="mb-4 grid gap-3 border-b pb-4 md:grid-cols-4"
            >
              <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-2">
                <span>Название темы</span>
                <input
                  className="input"
                  name="title"
                  defaultValue={topic.title}
                  required
                />
              </label>
              <label className="flex flex-col gap-1 text-sm text-slate-600">
                <span>Порядок</span>
                <input
                  className="input"
                  name="order"
                  type="number"
                  min="1"
                  defaultValue={topic.order}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  name="isRequired"
                  type="checkbox"
                  defaultChecked={topic.isRequired}
                />
                Обязательная тема
              </label>
              <label className="flex flex-col gap-1 text-sm text-slate-600 md:col-span-4">
                <span>Описание темы</span>
                <textarea
                  className="input"
                  name="description"
                  defaultValue={topic.description ?? ""}
                />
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
                <p className="text-sm text-slate-500">
                  ID темы: <code>{topic.id}</code>
                </p>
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
                    className="grid gap-3 md:grid-cols-3"
                  >
                    <textarea
                      className="input md:col-span-3"
                      name="text"
                      defaultValue={question.text}
                      required
                    />
                    <select
                      className="input"
                      name="type"
                      defaultValue={question.type}
                    >
                      <option value="SINGLE_CHOICE">Один вариант</option>
                      <option value="MULTIPLE_CHOICE">
                        Несколько вариантов
                      </option>
                      <option value="TEXT">Текстовый ответ</option>
                    </select>
                    <input
                      className="input"
                      name="difficulty"
                      type="number"
                      min="1"
                      max="5"
                      defaultValue={question.difficulty}
                    />
                    <input
                      className="input"
                      name="weight"
                      type="number"
                      min="0.1"
                      step="0.1"
                      defaultValue={question.weight}
                    />
                    <input
                      className="input"
                      name="timeLimitSec"
                      type="number"
                      min="10"
                      defaultValue={question.timeLimitSec}
                    />
                    <input
                      className="input"
                      name="correctIndexes"
                      defaultValue={correctIndexes(question)}
                      placeholder="Правильные варианты: 0 или 0,2"
                    />
                    <input
                      className="input"
                      name="keywords"
                      defaultValue={questionKeywords(question)}
                      placeholder="Ключевые слова через запятую"
                    />
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        name="isActive"
                        type="checkbox"
                        defaultChecked={question.isActive ?? true}
                      />
                      Активен
                    </label>
                    <textarea
                      className="input md:col-span-3"
                      name="options"
                      defaultValue={question.options
                        .map((option) => option.text)
                        .join("\n")}
                      placeholder="Варианты ответа, каждый с новой строки"
                    />
                    <textarea
                      className="input md:col-span-3"
                      name="referenceAnswer"
                      defaultValue={question.referenceAnswer ?? ""}
                      placeholder="Эталонный ответ"
                    />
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
                        <p className="text-xs text-slate-500">
                          ID вопроса: <code>{question.id}</code>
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
            <form
              onSubmit={(event) => createQuestion(event, topic.id)}
              className="mt-4 grid items-end gap-3 border-t pt-4 md:grid-cols-3"
            >
              <textarea
                className="input md:col-span-3"
                name="text"
                placeholder="Текст вопроса"
                required
              />
              <select
                className="input"
                name="type"
                defaultValue="SINGLE_CHOICE"
              >
                <option value="SINGLE_CHOICE">Один вариант</option>
                <option value="MULTIPLE_CHOICE">Несколько вариантов</option>
                <option value="TEXT">Текстовый ответ</option>
              </select>
              <input
                className="input"
                name="difficulty"
                type="number"
                min="1"
                max="5"
                defaultValue="3"
                placeholder="Сложность"
              />
              <input
                className="input"
                name="weight"
                type="number"
                min="0.1"
                step="0.1"
                defaultValue="1"
                placeholder="Вес"
              />
              <input
                className="input"
                name="timeLimitSec"
                type="number"
                min="10"
                defaultValue="60"
                placeholder="Время, сек."
              />
              <input
                className="input"
                name="correctIndexes"
                defaultValue="0"
                placeholder="Правильные варианты: 0 или 0,2"
              />
              <input
                className="input"
                name="keywords"
                placeholder="Ключевые слова для TEXT через запятую"
              />
              <textarea
                className="input md:col-span-3"
                name="options"
                placeholder="Варианты ответа, каждый с новой строки"
              />
              <textarea
                className="input md:col-span-3"
                name="referenceAnswer"
                placeholder="Эталонный ответ"
              />
              <button
                className="btn"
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
          )}
        </section>
      ))}
    </div>
  );
}
