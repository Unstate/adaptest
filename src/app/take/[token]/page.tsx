/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import { useEffect, useState } from "react";
export default function TakePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const [token, setToken] = useState(""),
    [state, setState] = useState<any>(null),
    [q, setQ] = useState<any>(null),
    [started, setStarted] = useState(false),
    [startedAt, setStartedAt] = useState(Date.now()),
    [selected, setSelected] = useState<string[]>([]),
    [text, setText] = useState("");
  useEffect(() => {
    params.then((p) => {
      setToken(p.token);
      fetch(`/api/take/${p.token}`)
        .then((r) => r.json())
        .then(setState);
    });
  }, [params]);
  async function event(type: string, meta = {}) {
    if (token)
      await fetch(`/api/take/${token}/event`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, questionId: q?.id, metadata: meta }),
      });
  }
  useEffect(() => {
    if (!started) return;
    const blur = () => event("BLUR_WINDOW");
    const vis = () =>
      document.hidden && event("BLUR_WINDOW", { visibility: "hidden" });
    const unload = (e: BeforeUnloadEvent) => {
      event("TAB_CLOSE_ATTEMPT");
      e.preventDefault();
    };
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("beforeunload", unload);
    };
  }, [started, q, token]);
  useEffect(() => {
    if (!q) return;
    const t = setTimeout(
      () => event("TIME_EXCEEDED", { limit: q.timeLimitSec }),
      q.timeLimitSec * 1000,
    );
    return () => clearTimeout(t);
  }, [q]);
  async function start() {
    const r = await fetch(`/api/take/${token}/start`, { method: "POST" });
    const j = await r.json();
    setQ(j.nextQuestion);
    setStarted(true);
    setStartedAt(Date.now());
  }
  async function answer() {
    const r = await fetch(`/api/take/${token}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        questionId: q.id,
        selectedOptionIds: selected,
        answerText: text,
        timeSpentSec: Math.round((Date.now() - startedAt) / 1000),
      }),
    });
    const j = await r.json();
    setSelected([]);
    setText("");
    setStartedAt(Date.now());
    if (j.completed) {
      setState({
        completed: true,
        message: "Тест завершен. Спасибо за прохождение.",
      });
      setQ(null);
    } else setQ(j.nextQuestion);
  }
  if (!state) return <main className="p-8">Загрузка...</main>;
  if (state.completed || state.error)
    return (
      <main className="mx-auto max-w-2xl p-8">
        <div className="card p-6">
          <h1 className="text-xl font-semibold">
            {state.message || state.error}
          </h1>
        </div>
      </main>
    );
  if (!started)
    return (
      <main className="mx-auto max-w-2xl p-8">
        <div className="card space-y-3 p-6">
          <h1 className="text-2xl font-semibold">Техническое тестирование</h1>
          <p>{state.candidate.fullName}</p>
          <p>
            {state.vacancy.title} · {state.test.title}
          </p>
          <p className="text-sm text-slate-600">
            Во время теста фиксируются потеря фокуса, копирование, вставка,
            превышение времени и попытка закрытия вкладки.
          </p>
          <button className="btn" onClick={start}>
            Начать тест
          </button>
        </div>
      </main>
    );
  return (
    <main
      className="mx-auto max-w-3xl p-8"
      onCopy={() => event("COPY_ATTEMPT")}
    >
      <div className="card space-y-4 p-6">
        <div className="flex justify-between text-sm text-slate-500">
          <span>Сложность {q.difficulty}</span>
          <span>{q.timeLimitSec} сек.</span>
        </div>
        <h1 className="text-xl font-semibold">{q.text}</h1>
        {q.type === "TEXT" ? (
          <textarea
            className="input min-h-32"
            value={text}
            onPaste={() => event("PASTE_ATTEMPT")}
            onChange={(e) => setText(e.target.value)}
          />
        ) : (
          q.options.map((o: any) => (
            <label className="block rounded border p-2" key={o.id}>
              <input
                type={q.type === "MULTIPLE_CHOICE" ? "checkbox" : "radio"}
                name="answer"
                className="mr-2"
                checked={selected.includes(o.id)}
                onChange={(e) =>
                  setSelected(
                    q.type === "MULTIPLE_CHOICE"
                      ? e.target.checked
                        ? [...selected, o.id]
                        : selected.filter((x) => x !== o.id)
                      : [o.id],
                  )
                }
              />
              {o.text}
            </label>
          ))
        )}
        <button className="btn" onClick={answer}>
          Ответить
        </button>
      </div>
    </main>
  );
}
