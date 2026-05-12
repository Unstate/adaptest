"use client";

import { useState } from "react";
import { Edit3, Loader2, Plus, Save, X } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { labelValue } from "@/lib/labels";

type TestData = {
  id: string;
  title: string;
  description: string | null;
  specialization: string;
  targetLevel: string;
  isActive: boolean;
  topics: Array<{
    id: string;
    title: string;
    description: string | null;
    order: number;
    isRequired: boolean;
    questions: Array<{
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
    }>;
  }>;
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
  const [creatingQuestion, setCreatingQuestion] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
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
        throw new Error(
          await parseApiError(response, "Не удалось сохранить тест"),
        );
      }
      setTest((current) => ({ ...current, ...(data as Partial<TestData>) }));
      setToast({ type: "success", message: "Тест сохранен" });
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка сохранения",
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
        message: error instanceof Error ? error.message : "Ошибка создания",
      });
    } finally {
      setCreatingTopic(false);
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
      setToast({ type: "success", message: "Вопрос добавлен" });
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка создания",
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
      setEditingQuestionId(null);
      setToast({ type: "success", message: "Вопрос сохранен" });
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка сохранения",
      });
    } finally {
      setSavingQuestionId(null);
    }
  }

  function questionKeywords(question: TestData["topics"][number]["questions"][number]) {
    return Array.isArray(question.keywords) ? question.keywords.join(", ") : "";
  }

  function correctIndexes(question: TestData["topics"][number]["questions"][number]) {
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
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">
                {topic.order}. {topic.title}
              </h2>
              <p className="text-sm text-slate-500">
                ID темы: <code>{topic.id}</code>
              </p>
            </div>
            <span className="badge">{topic.isRequired ? "Обязательная" : "Дополнительная"}</span>
          </div>

          <div className="space-y-2">
            {topic.questions.map((question) => (
              <div className="rounded-md border p-3 text-sm" key={question.id}>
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
                      <option value="MULTIPLE_CHOICE">Несколько вариантов</option>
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
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{question.text}</p>
                        <p className="text-slate-500">
                          {labelValue(question.type)} · сложность{" "}
                          {question.difficulty} · вес {question.weight} ·{" "}
                          {question.timeLimitSec} сек.
                        </p>
                      </div>
                      {canEdit && (
                        <button
                          className="btn secondary"
                          onClick={() => setEditingQuestionId(question.id)}
                          type="button"
                        >
                          <Edit3 className="h-4 w-4" />
                          Изменить
                        </button>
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
