"use client";

/* eslint-disable react-hooks/exhaustive-deps */

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, Loader2, Plus, Search, X } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { labelValue } from "@/lib/labels";

function datetimeLocalValue(date: Date) {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function apiErrorMessage(status: number, result: any, fallback: string) {
  if (status === 403) return "Недостаточно прав для выполнения действия";
  if (status === 401) return "Сессия истекла. Войдите в систему заново";
  return result?.detail ?? result?.error ?? fallback;
}

export default function SessionsClient({
  canWrite = true,
}: {
  canWrite?: boolean;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [vacancies, setVacancies] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [status, setStatus] = useState("");
  const [testId, setTestId] = useState("");
  const [vacancyId, setVacancyId] = useState("");
  const [hasSuspicious, setHasSuspicious] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const defaultExpiresAt = datetimeLocalValue(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  );
  const pageSize = 20;

  function buildParams(
    nextPage = page,
    nextQ = q,
    nextStatus = status,
    nextTestId = testId,
    nextVacancyId = vacancyId,
    nextHasSuspicious = hasSuspicious,
  ) {
    const params = new URLSearchParams({
      q: nextQ,
      page: String(nextPage),
      pageSize: String(pageSize),
    });
    if (nextStatus) params.set("status", nextStatus);
    if (nextTestId) params.set("testId", nextTestId);
    if (nextVacancyId) params.set("vacancyId", nextVacancyId);
    if (nextHasSuspicious) params.set("hasSuspicious", nextHasSuspicious);
    return params;
  }

  async function load(
    nextPage = page,
    nextQ = q,
    nextStatus = status,
    nextTestId = testId,
    nextVacancyId = vacancyId,
    nextHasSuspicious = hasSuspicious,
  ) {
    setLoading(true);
    try {
      const params = buildParams(
        nextPage,
        nextQ,
        nextStatus,
        nextTestId,
        nextVacancyId,
        nextHasSuspicious,
      );
      const visibleParams = new URLSearchParams(params);
      visibleParams.delete("pageSize");
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}?${visibleParams.toString()}`,
      );
      const response = await fetch(`/api/sessions?${params.toString()}`);
      if (!response.ok) throw new Error("Не удалось загрузить тестовые сессии");
      const result = await response.json();
      if (Array.isArray(result)) {
        setItems(result);
        setTotal(result.length);
      } else {
        setItems(result.items);
        setTotal(result.total);
      }
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка загрузки",
      });
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQ(params.get("q") || "");
    setDebouncedQ(params.get("q") || "");
    setStatus(params.get("status") || "");
    setTestId(params.get("testId") || "");
    setVacancyId(params.get("vacancyId") || "");
    setHasSuspicious(params.get("hasSuspicious") || "");
    setPage(Math.max(1, Number(params.get("page") || 1)));
    setReady(true);

    Promise.all([
      fetch("/api/candidates").then((response) => response.json()),
      fetch("/api/vacancies").then((response) => response.json()),
      fetch("/api/tests").then((response) => response.json()),
    ])
      .then(([candidatesData, vacanciesData, testsData]) => {
        setCandidates(candidatesData);
        setVacancies(vacanciesData);
        setTests(testsData);
      })
      .catch(() => {
        setCandidates([]);
        setVacancies([]);
        setTests([]);
      });
  }, []);

  useEffect(() => {
    if (ready) load();
  }, [page, ready]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
      load(1, q);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [q]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const nextErrors = validateSessionForm(data);
    setErrors(nextErrors);

    try {
      if (Object.keys(nextErrors).length > 0) {
        throw new Error("Проверьте поля формы");
      }
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          apiErrorMessage(response.status, result, "Не удалось создать сессию"),
        );
      }
      const url = `${location.origin}${result.takeUrl}`;
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      setToast({
        type: "success",
        message: `Сессия создана. Ссылка скопирована: ${url}`,
      });
      form.reset();
      setErrors({});
      await load();
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка создания сессии",
      });
    } finally {
      setCreating(false);
    }
  }

  function validateSessionForm(data: Record<string, FormDataEntryValue>) {
    const labels: Record<string, string> = {
      candidateId: "Кандидат",
      vacancyId: "Вакансия",
      testId: "Тест",
      expiresAt: "Срок действия ссылки",
    };
    const nextErrors: Record<string, string> = {};
    for (const [name, label] of Object.entries(labels)) {
      if (!String(data[name] ?? "").trim()) {
        nextErrors[name] = `${label}: заполните поле`;
      }
    }
    const expiresAt = new Date(String(data.expiresAt ?? ""));
    if (
      !nextErrors.expiresAt &&
      (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date())
    ) {
      nextErrors.expiresAt = "Срок действия ссылки: выберите будущую дату";
    }
    return nextErrors;
  }

  function clearFieldError(name: string) {
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  async function copyText(value: string, message: string) {
    await navigator.clipboard?.writeText(value).catch(() => undefined);
    setToast({ type: "success", message });
  }
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function applySearch() {
    setPage(1);
    load(1);
  }

  function resetFilters() {
    setQ("");
    setStatus("");
    setTestId("");
    setVacancyId("");
    setHasSuspicious("");
    setPage(1);
    load(1, "", "", "", "", "");
  }

  function clearSearch() {
    setQ("");
    setDebouncedQ("");
    setPage(1);
    load(1, "");
  }

  return (
    <div className="space-y-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-semibold">Тестовые сессии</h1>
        <div className="flex gap-2">
          <input
            className="input w-full md:w-72"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Поиск по кандидату"
          />
          <button
            className="btn secondary"
            disabled={loading}
            onClick={applySearch}
            type="button"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Найти
          </button>
          <button
            className="btn secondary"
            disabled={loading || (!q && !debouncedQ)}
            onClick={clearSearch}
            type="button"
          >
            <X className="h-4 w-4" />
            Очистить
          </button>
        </div>
      </div>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">Фильтры</h2>
        <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Статус</span>
          <select
            className="input"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Все</option>
            {["CREATED", "IN_PROGRESS", "COMPLETED", "EXPIRED", "CANCELLED"].map(
              (value) => (
                <option key={value} value={value}>
                  {labelValue(value)}
                </option>
              ),
            )}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Тест</span>
          <select
            className="input"
            value={testId}
            onChange={(event) => setTestId(event.target.value)}
          >
            <option value="">Все тесты</option>
            {tests.map((test) => (
              <option key={test.id} value={test.id}>
                {test.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Вакансия</span>
          <select
            className="input"
            value={vacancyId}
            onChange={(event) => setVacancyId(event.target.value)}
          >
            <option value="">Все вакансии</option>
            {vacancies.map((vacancy) => (
              <option key={vacancy.id} value={vacancy.id}>
                {vacancy.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Подозрительная активность</span>
          <select
            className="input"
            value={hasSuspicious}
            onChange={(event) => setHasSuspicious(event.target.value)}
          >
            <option value="">Все</option>
            <option value="true">Есть события</option>
            <option value="false">Нет событий</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button
            className="btn secondary"
            disabled={loading}
            onClick={applySearch}
            type="button"
          >
            <Search className="h-4 w-4" />
            Найти
          </button>
          <button
            className="btn secondary"
            disabled={loading}
            onClick={resetFilters}
            type="button"
          >
            <X className="h-4 w-4" />
            Сбросить фильтры
          </button>
        </div>
        </div>
      </section>

      {canWrite ? (
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Форма создания</h2>
        <form
          onSubmit={submit}
          noValidate
          className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1.25fr)_minmax(0,1.25fr)_minmax(0,1fr)_auto]"
        >
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Кандидат</span>
          <select
            className="input"
            name="candidateId"
            defaultValue=""
            disabled={creating}
            aria-invalid={Boolean(errors.candidateId)}
            onChange={() => clearFieldError("candidateId")}
          >
            <option value="" disabled>
              Выберите кандидата
            </option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.fullName} · {candidate.email}
              </option>
            ))}
          </select>
          <p className="field-error">{errors.candidateId}</p>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Вакансия</span>
          <select
            className="input"
            name="vacancyId"
            defaultValue=""
            disabled={creating}
            aria-invalid={Boolean(errors.vacancyId)}
            onChange={() => clearFieldError("vacancyId")}
          >
            <option value="" disabled>
              Выберите вакансию
            </option>
            {vacancies.map((vacancy) => (
              <option key={vacancy.id} value={vacancy.id}>
                {vacancy.title} · {vacancy.company?.name ?? "без компании"}
              </option>
            ))}
          </select>
          <p className="field-error">{errors.vacancyId}</p>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Тест</span>
          <select
            className="input"
            name="testId"
            defaultValue=""
            disabled={creating}
            aria-invalid={Boolean(errors.testId)}
            onChange={() => clearFieldError("testId")}
          >
            <option value="" disabled>
              Выберите тест
            </option>
            {tests.map((test) => (
              <option key={test.id} value={test.id}>
                {test.title} · {test.specialization}
              </option>
            ))}
          </select>
          <p className="field-error">{errors.testId}</p>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          <span>Срок действия ссылки</span>
          <input
            className="input"
            name="expiresAt"
            type="datetime-local"
            step="60"
            defaultValue={defaultExpiresAt}
            disabled={creating}
            aria-invalid={Boolean(errors.expiresAt)}
            onChange={() => clearFieldError("expiresAt")}
          />
          <p className="field-error">{errors.expiresAt}</p>
        </label>
        <button
          className="btn mb-5 h-10 self-end whitespace-nowrap"
          disabled={creating}
          type="submit"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Создать сессию
        </button>
        </form>
        </section>
      ) : (
        <div className="card p-4 text-sm text-slate-600">
          Функционал не доступен для данной роли. Доступен для ролей: ADMIN,
          RESOURCE_MANAGER, RESOURCE_ADMIN.
        </div>
      )}

      <div className="card overflow-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Кандидат</th>
              <th>Вакансия</th>
              <th>Тест</th>
              <th>Статус</th>
              <th>Одноразовая ссылка</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map((session) => (
              <tr
                className={session.status === "EXPIRED" ? "bg-red-50 text-red-900" : undefined}
                key={session.id}
              >
                <td>{session.candidate.fullName}</td>
                <td>{session.vacancy.title}</td>
                <td>{session.test.title}</td>
                <td>{labelValue(session.status)}</td>
                <td>
                  <code>/take/{session.token}</code>
                </td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="btn secondary"
                      onClick={() =>
                        copyText(
                          `${location.origin}/take/${session.token}`,
                          "Ссылка скопирована",
                        )
                      }
                      type="button"
                    >
                      <Copy className="h-4 w-4" />
                      Скопировать
                    </button>
                    <Link
                      className="btn secondary"
                      href={`/sessions/${session.id}`}
                    >
                      Открыть
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && (
          <p className="p-4 text-sm text-slate-500">Загрузка сессий...</p>
        )}
        {!loading && !items.length && (
          <p className="p-4 text-sm text-slate-500">Сессии не найдены</p>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t p-3 text-sm text-slate-600">
            <span>
              Страница {page} из {totalPages}. Всего сессий: {total}
            </span>
            <div className="flex gap-2">
              <button
                className="btn secondary"
                disabled={loading || page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                type="button"
              >
                Назад
              </button>
              <button
                className="btn secondary"
                disabled={loading || page >= totalPages}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                type="button"
              >
                Вперед
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
