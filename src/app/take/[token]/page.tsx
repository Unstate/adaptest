/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";

type TakeState = {
  candidate?: { fullName: string };
  vacancy?: { title: string };
  test?: { title: string };
  completed?: boolean;
  error?: string;
  message?: string;
};

type Question = {
  id: string;
  text: string;
  type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "TEXT";
  difficulty: number;
  timeLimitSec: number;
  options: Array<{ id: string; text: string }>;
};

export default function TakePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const [token, setToken] = useState("");
  const [state, setState] = useState<TakeState | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [started, setStarted] = useState(false);
  const [questionStartedAt, setQuestionStartedAt] = useState(Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const lastEventRef = useRef<{ type: string; at: number } | null>(null);

  const canAnswer = useMemo(() => {
    if (!question || answering) return false;
    if (question.type === "TEXT") return text.trim().length > 0;
    return selected.length > 0;
  }, [answering, question, selected.length, text]);

  useEffect(() => {
    params.then(async (payload) => {
      setToken(payload.token);
      try {
        const response = await fetch(`/api/take/${payload.token}`);
        setState(await response.json());
      } catch {
        setState({ error: "Не удалось загрузить тестовую сессию" });
      } finally {
        setLoading(false);
      }
    });
  }, [params]);

  async function recordEvent(type: string, metadata = {}) {
    if (!token) return;
    const now = Date.now();
    if (
      lastEventRef.current?.type === type &&
      now - lastEventRef.current.at < 2000
    ) {
      return;
    }
    lastEventRef.current = { type, at: now };
    await fetch(`/api/take/${token}/event`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        type,
        questionId: question?.id,
        metadata,
      }),
    }).catch(() => undefined);
  }

  function recordCloseEvent() {
    if (!token || !question) return;
    const payload = JSON.stringify({
      type: "TEST_CLOSED",
      questionId: question.id,
      metadata: { reason: "beforeunload" },
    });
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon?.(`/api/take/${token}/event`, blob);
  }

  useEffect(() => {
    if (!started || !question) return;
    const onBlur = () => recordEvent("BLUR_WINDOW");
    const onVisibilityChange = () => {
      if (document.hidden) {
        recordEvent("BLUR_WINDOW", { visibility: "hidden" });
      }
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      recordCloseEvent();
      event.preventDefault();
      event.returnValue =
        "если вы закроете данную вкладку тест будет не пройденным";
      return event.returnValue;
    };

    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [started, question?.id, token]);

  useEffect(() => {
    if (!question) return;
    setElapsedSec(0);
    const interval = window.setInterval(() => {
      setElapsedSec(Math.round((Date.now() - questionStartedAt) / 1000));
    }, 1000);
    const timeout = window.setTimeout(() => {
      recordEvent("TIME_EXCEEDED", { limit: question.timeLimitSec });
      setToast({
        type: "error",
        message: "Нормативное время ответа превышено",
      });
    }, question.timeLimitSec * 1000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [question?.id, questionStartedAt]);

  async function start() {
    setStarting(true);
    try {
      const response = await fetch(`/api/take/${token}/start`, {
        method: "POST",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Не удалось начать тест");
      }
      setQuestion(result.nextQuestion);
      setStarted(true);
      setQuestionStartedAt(Date.now());
      setToast({ type: "success", message: "Тест начат" });
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка запуска",
      });
    } finally {
      setStarting(false);
    }
  }

  async function answer() {
    if (!question || !canAnswer) return;
    setAnswering(true);
    try {
      const response = await fetch(`/api/take/${token}/answer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          selectedOptionIds: selected,
          answerText: text,
          timeSpentSec: Math.round((Date.now() - questionStartedAt) / 1000),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Не удалось записать ответ");
      }

      setSelected([]);
      setText("");
      setQuestionStartedAt(Date.now());
      setToast({ type: "success", message: "Ответ записан" });

      if (result.completed) {
        setStarted(false);
        setState({
          completed: true,
          message: "Тест завершен. Спасибо за прохождение.",
        });
        setQuestion(null);
      } else {
        setQuestion(result.nextQuestion);
      }
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка ответа",
      });
    } finally {
      setAnswering(false);
    }
  }

  if (loading || !state) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
      </main>
    );
  }

  if (state.completed || state.error) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <div className="card p-6">
          <h1 className="text-xl font-semibold">
            {state.message || state.error}
          </h1>
        </div>
      </main>
    );
  }

  if (!started) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <Toast toast={toast} onClose={() => setToast(null)} />
        <div className="card space-y-3 p-6">
          <h1 className="text-2xl font-semibold">Техническое тестирование</h1>
          <p>{state.candidate?.fullName}</p>
          <p>
            {state.vacancy?.title} · {state.test?.title}
          </p>
          <p className="text-sm text-slate-600">
            Во время теста фиксируются потеря фокуса, копирование, вставка,
            превышение времени и попытка закрытия вкладки.
          </p>
          <button className="btn" disabled={starting} onClick={start}>
            {starting && <Loader2 className="h-4 w-4 animate-spin" />}
            Начать тест
          </button>
        </div>
      </main>
    );
  }

  if (!question) return null;

  const progress = Math.min(100, (elapsedSec / question.timeLimitSec) * 100);

  return (
    <main
      className="mx-auto max-w-3xl p-8"
      onCopy={() => recordEvent("COPY_ATTEMPT")}
    >
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <span>Сложность {question.difficulty}</span>
          <span>
            Время: {elapsedSec} / {question.timeLimitSec} сек.
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded bg-slate-100">
          <div
            className={`h-full transition-all ${
              elapsedSec > question.timeLimitSec ? "bg-red-500" : "bg-blue-600"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <h1 className="text-xl font-semibold">{question.text}</h1>
        {question.type === "TEXT" ? (
          <textarea
            className="input min-h-32"
            value={text}
            disabled={answering}
            onPaste={() => recordEvent("PASTE_ATTEMPT")}
            onChange={(event) => setText(event.target.value)}
          />
        ) : (
          <div className="space-y-2">
            {question.options.map((option) => (
              <label
                className="block rounded border p-2 transition hover:border-blue-300 hover:bg-blue-50"
                key={option.id}
              >
                <input
                  type={
                    question.type === "MULTIPLE_CHOICE" ? "checkbox" : "radio"
                  }
                  name="answer"
                  className="mr-2"
                  disabled={answering}
                  checked={selected.includes(option.id)}
                  onChange={(event) =>
                    setSelected(
                      question.type === "MULTIPLE_CHOICE"
                        ? event.target.checked
                          ? [...selected, option.id]
                          : selected.filter((id) => id !== option.id)
                        : [option.id],
                    )
                  }
                />
                {option.text}
              </label>
            ))}
          </div>
        )}
        <button className="btn" disabled={!canAnswer} onClick={answer}>
          {answering && <Loader2 className="h-4 w-4 animate-spin" />}
          Ответить
        </button>
      </div>
    </main>
  );
}
