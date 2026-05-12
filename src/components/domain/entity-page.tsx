/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { fieldLabel, labelValue } from "@/lib/labels";

type Field = {
  name: string;
  label: string;
  type?: string;
  options?: string[];
  required?: boolean;
  relation?: {
    endpoint: string;
    labelPath: string;
    placeholder: string;
  };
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
  if (typeof column === "string") {
    return { key: column, label: fieldLabel[column] ?? column };
  }
  return column;
}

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

export function EntityPage({
  title,
  endpoint,
  fields,
  columns,
  detailBase,
  canWrite = true,
}: {
  title: string;
  endpoint: string;
  fields: Field[];
  columns: Column[];
  detailBase?: string;
  canWrite?: boolean;
}) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [relationOptions, setRelationOptions] = useState<
    Record<string, Record<string, unknown>[]>
  >({});

  async function load() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q,
        page: String(page),
        pageSize: String(pageSize),
      });
      const response = await fetch(`${endpoint}?${params.toString()}`);
      if (!response.ok) throw new Error("Не удалось загрузить данные");
      const result = await response.json();
      if (Array.isArray(result)) {
        setItems(result);
        setTotal(result.length);
      } else {
        setItems(result.items);
        setTotal(result.total);
      }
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
    fields
      .filter((field) => field.relation)
      .forEach(async (field) => {
        try {
          const response = await fetch(field.relation!.endpoint);
          if (!response.ok) return;
          const data = await response.json();
          setRelationOptions((current) => ({
            ...current,
            [field.name]: data,
          }));
        } catch {
          setRelationOptions((current) => ({
            ...current,
            [field.name]: [],
          }));
        }
      });
  }, []);

  useEffect(() => {
    load();
  }, [page]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const hasAnyValue = Object.values(data).some((value) =>
      String(value ?? "").trim(),
    );
    const emptyRequiredFields = fields.filter((field) => {
      if (field.required === false) return false;
      return !String(data[field.name] ?? "").trim();
    });

    try {
      if (!hasAnyValue) {
        throw new Error("Заполните обязательные поля формы");
      }
      if (emptyRequiredFields.length > 0) {
        throw new Error(
          `Заполните обязательные поля: ${emptyRequiredFields
            .map((field) => field.label)
            .join(", ")}`,
        );
      }
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(
            response,
            "Запись не сохранена. Проверьте поля формы и права доступа.",
          ),
        );
      }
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
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Не удалось удалить запись"),
        );
      }
      setToast({
        type: "success",
        message: "Запись удалена или архивирована",
      });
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

  async function copyId(id: string) {
    await navigator.clipboard?.writeText(id).catch(() => undefined);
    setToast({ type: "success", message: "ID скопирован" });
  }

  async function toggleArchive(item: Record<string, unknown>) {
    const id = String(item.id);
    const nextValue = !Boolean(item.isArchived);
    setUpdatingId(id);
    try {
      const response = await fetch(`${endpoint}/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ isArchived: nextValue }),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(
            response,
            "Не удалось обновить архивный статус",
          ),
        );
      }
      setToast({
        type: "success",
        message: nextValue
          ? "Компания перенесена в архив"
          : "Компания возвращена из архива",
      });
      await load();
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка обновления",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  const tableColumns = [
    { key: "id", label: "ID" },
    ...columns.map(normalizeColumn),
  ];
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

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
            onClick={() => {
              setPage(1);
              if (page === 1) load();
            }}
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

      {canWrite ? (
        <form
          onSubmit={submit}
          className="card grid items-end gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {fields.map((field) =>
            field.relation ? (
              <label
                className="flex min-w-0 flex-col gap-1 text-sm text-slate-600"
                key={field.name}
              >
                <span>{field.label}</span>
                <select
                  className="input"
                  name={field.name}
                  defaultValue=""
                  disabled={saving}
                >
                  <option value="">{field.relation.placeholder}</option>
                  {(relationOptions[field.name] ?? []).map((option) => (
                    <option value={String(option.id)} key={String(option.id)}>
                      {String(
                        readPath(option, field.relation!.labelPath) ??
                          option.id,
                      )}
                    </option>
                  ))}
                </select>
              </label>
            ) : field.options ? (
              <label
                className="flex min-w-0 flex-col gap-1 text-sm text-slate-600"
                key={field.name}
              >
                <span>{field.label}</span>
                <select
                  className="input"
                  name={field.name}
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
              </label>
            ) : (
              <label
                className="flex min-w-0 flex-col gap-1 text-sm text-slate-600"
                key={field.name}
              >
                <span>{field.label}</span>
                <input
                  className="input"
                  name={field.name}
                  type={field.type || "text"}
                  placeholder={field.label}
                  disabled={saving}
                />
              </label>
            ),
          )}
          <button className="btn" disabled={saving} type="submit">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Создать
          </button>
        </form>
      ) : (
        <div className="card p-4 text-sm text-slate-600">
          У вашей роли нет прав на создание и редактирование записей в этом
          разделе.
        </div>
      )}

      <div className="card overflow-auto">
        <table className="table">
          <thead>
            <tr>
              {tableColumns.map((column) => (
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
                  {tableColumns.map((column) =>
                    column.key === "id" ? (
                      <td key={column.key}>
                        <button
                          className="rounded bg-slate-100 px-2 py-1 font-mono text-xs text-slate-700 transition hover:bg-blue-100 hover:text-blue-800"
                          onClick={() => copyId(id)}
                          title="Скопировать ID"
                          type="button"
                        >
                          {id.slice(0, 8)}...
                        </button>
                      </td>
                    ) : (
                      <td key={column.key}>
                        {labelValue(readPath(item, column.key))}
                      </td>
                    ),
                  )}
                  <td>
                    <div className="flex flex-wrap gap-2">
                      {detailBase && (
                        <Link
                          className="btn secondary"
                          href={`${detailBase}/${id}`}
                        >
                          Открыть
                        </Link>
                      )}
                      {canWrite && endpoint === "/api/companies" && (
                        <button
                          className="btn secondary"
                          disabled={updatingId === id}
                          onClick={() => toggleArchive(item)}
                          type="button"
                        >
                          {updatingId === id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : item.isArchived ? (
                            <ArchiveRestore className="h-4 w-4" />
                          ) : (
                            <Archive className="h-4 w-4" />
                          )}
                          {item.isArchived ? "Вернуть" : "В архив"}
                        </button>
                      )}
                      {canWrite && (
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
                      )}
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
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t p-3 text-sm text-slate-600">
            <span>
              Страница {page} из {totalPages}. Всего записей: {total}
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
