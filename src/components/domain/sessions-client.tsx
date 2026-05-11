"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, Loader2, Plus } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { labelValue } from "@/lib/labels";

export default function SessionsClient() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/sessions");
      if (!response.ok) throw new Error("Не удалось загрузить тестовые сессии");
      setItems(await response.json());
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
    load();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "Не удалось создать сессию");
      const url = `${location.origin}${result.takeUrl}`;
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      setToast({
        type: "success",
        message: `Сессия создана. Ссылка скопирована: ${url}`,
      });
      form.reset();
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

  async function copyLink(token: string) {
    const url = `${location.origin}/take/${token}`;
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    setToast({ type: "success", message: "Ссылка скопирована" });
  }

  return (
    <div className="space-y-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <h1 className="text-2xl font-semibold">Тестовые сессии</h1>

      <form onSubmit={submit} className="card grid gap-3 p-4 md:grid-cols-4">
        <input
          className="input"
          name="candidateId"
          placeholder="ID кандидата"
          disabled={creating}
        />
        <input
          className="input"
          name="vacancyId"
          placeholder="ID вакансии"
          disabled={creating}
        />
        <input
          className="input"
          name="testId"
          placeholder="ID теста"
          disabled={creating}
        />
        <input
          className="input"
          name="expiresAt"
          type="datetime-local"
          disabled={creating}
        />
        <button className="btn" disabled={creating} type="submit">
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Создать сессию
        </button>
      </form>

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
              <tr key={session.id}>
                <td>{session.candidate.fullName}</td>
                <td>{session.vacancy.title}</td>
                <td>{session.test.title}</td>
                <td>{labelValue(session.status)}</td>
                <td>
                  <code>/take/{session.token}</code>
                </td>
                <td>
                  <div className="flex gap-2">
                    <button
                      className="btn secondary"
                      onClick={() => copyLink(session.token)}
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
      </div>
    </div>
  );
}
