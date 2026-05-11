/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, Search, Trash2 } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { fieldLabel, labelValue } from "@/lib/labels";

type Field = {
  name: string;
  label: string;
  type?: string;
  options?: string[];
};

type Column = string | { key: string; label: string };

function readPath(item: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => {
    if (current && typeof current === "object") {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, item);
}

function normalizeColumn(column: Column) {
  if (typeof column === "string")
    return { key: column, label: fieldLabel[column] ?? column };
  return column;
}

export function EntityPage({
  title,
  endpoint,
  fields,
  columns,
  detailBase,
}: {
  title: string;
  endpoint: string;
  fields: Field[];
  columns: Column[];
  detailBase?: string;
}) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(`${endpoint}?q=${encodeURIComponent(q)}`);
      if (!response.ok) throw new Error("Не удалось загрузить данные");
      setItems(await response.json());
    } catch (error) {
      setItems([]);
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка загрузки",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok)
        throw new Error(
          "Запись не сохранена. Проверьте поля формы и права доступа.",
        );
      form.reset();
      setToast({ type: "success", message: "Запись создана" });
      await load();
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка сохранения",
      });
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`${endpoint}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Не удалось удалить запись");
      setToast({ type: "success", message: "Запись удалена или архивирована" });
      await load();
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка удаления",
      });
    } finally {
      setDeletingId(null);
    }
  }

  const normalizedColumns = columns.map(normalizeColumn);

  return (
    <div className="space-y-4">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <div className="flex gap-2">
          <input
            className="input w-full md:w-72"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Поиск"
          />
          <button
            className="btn secondary"
            disabled={loading}
            onClick={load}
            type="button"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Найти
          </button>
        </div>
      </div>

      <form onSubmit={submit} className="card grid gap-3 p-4 md:grid-cols-3">
        {fields.map((field) =>
          field.options ? (
            <select
              className="input"
              name={field.name}
              key={field.name}
              defaultValue=""
              disabled={saving}
            >
              <option value="" disabled>
                {field.label}
              </option>
              {field.options.map((option) => (
                <option value={option} key={option}>
                  {labelValue(option)}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="input"
              key={field.name}
              name={field.name}
              type={field.type || "text"}
              placeholder={field.label}
              disabled={saving}
            />
          ),
        )}
        <button className="btn" disabled={saving} type="submit">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Создать
        </button>
      </form>

      <div className="card overflow-auto">
        <table className="table">
          <thead>
            <tr>
              {normalizedColumns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const id = String(item.id);
              return (
                <tr key={id}>
                  {normalizedColumns.map((column) => (
                    <td key={column.key}>
                      {labelValue(readPath(item, column.key))}
                    </td>
                  ))}
                  <td>
                    <div className="flex gap-2">
                      {detailBase && (
                        <Link
                          className="btn secondary"
                          href={`${detailBase}/${id}`}
                        >
                          Открыть
                        </Link>
                      )}
                      <button
                        className="btn secondary"
                        disabled={deletingId === id}
                        onClick={() => remove(id)}
                        type="button"
                      >
                        {deletingId === id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {loading && (
          <p className="p-4 text-sm text-slate-500">Загрузка данных...</p>
        )}
        {!loading && !items.length && (
          <p className="p-4 text-sm text-slate-500">Данные не найдены</p>
        )}
      </div>
    </div>
  );
}
