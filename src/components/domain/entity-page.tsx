/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { fieldLabel, labelValue } from "@/lib/labels";

type RelationConfig = {
  endpoint: string;
  labelPath: string;
  placeholder: string;
};

type Field = {
  name: string;
  label: string;
  type?: string;
  options?: string[];
  required?: boolean;
  relation?: RelationConfig;
};

type Filter = {
  name: string;
  label: string;
  options?: Array<string | { value: string; label: string }>;
  relation?: RelationConfig;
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
  filters = [],
}: {
  title: string;
  endpoint: string;
  fields: Field[];
  columns: Column[];
  detailBase?: string;
  canWrite?: boolean;
  filters?: Filter[];
}) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const pageSize = 20;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [relationOptions, setRelationOptions] = useState<
    Record<string, Record<string, unknown>[]>
  >({});

  const tableColumns = useMemo(
    () => [{ key: "id", label: "ID" }, ...columns.map(normalizeColumn)],
    [columns],
  );
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function buildParams(
    nextPage = page,
    nextQ = q,
    nextFilters = filterValues,
  ) {
    const params = new URLSearchParams({
      q: nextQ,
      page: String(nextPage),
      pageSize: String(pageSize),
    });
    for (const filter of filters) {
      const value = nextFilters[filter.name];
      if (value) params.set(filter.name, value);
    }
    return params;
  }

  function syncUrl(params: URLSearchParams) {
    if (typeof window === "undefined") return;
    const visibleParams = new URLSearchParams(params);
    visibleParams.delete("pageSize");
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${visibleParams.toString()}`,
    );
  }

  async function load(nextPage = page, nextQ = q, nextFilters = filterValues) {
    setLoading(true);
    try {
      const params = buildParams(nextPage, nextQ, nextFilters);
      syncUrl(params);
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
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setQ(params.get("q") || "");
    setPage(Math.max(1, Number(params.get("page") || 1)));
    const nextFilters: Record<string, string> = {};
    for (const filter of filters) {
      nextFilters[filter.name] = params.get(filter.name) || "";
    }
    setFilterValues(nextFilters);
    setReady(true);
  }, []);

  useEffect(() => {
    [...fields, ...filters]
      .filter((field) => field.relation)
      .forEach(async (field) => {
        try {
          const response = await fetch(field.relation!.endpoint);
          if (!response.ok) return;
          const data = await response.json();
          setRelationOptions((current) => ({
            ...current,
            [field.name]: Array.isArray(data) ? data : data.items,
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
    if (ready) load(page);
  }, [page, ready]);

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
      await load(1);
      setPage(1);
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка сохранения",
      });
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Удалить или архивировать запись?")) return;
    setDeletingId(id);
    try {
      const response = await fetch(`${endpoint}/${id}`, { method: "DELETE" });
      if (!response.ok) {
        throw new Error(await parseApiError(response, "Не удалось удалить запись"));
      }
      setToast({
        type: "success",
        message: "Запись удалена или архивирована",
      });
      await load(page);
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
      await load(page);
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка обновления",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  function applySearch() {
    setPage(1);
    load(1);
  }

  function resetFilters() {
    const nextFilters = Object.fromEntries(
      filters.map((filter) => [filter.name, ""]),
    );
    setQ("");
    setFilterValues(nextFilters);
    setPage(1);
    load(1, "", nextFilters);
  }

  function renderFilter(filter: Filter) {
    const value = filterValues[filter.name] ?? "";
    const commonProps = {
      className: "input",
      value,
      onChange: (event: React.ChangeEvent<HTMLSelectElement>) =>
        setFilterValues((current) => ({
          ...current,
          [filter.name]: event.target.value,
        })),
    };

    return (
      <label
        className="flex min-w-0 flex-col gap-1 text-sm text-slate-600"
        key={filter.name}
      >
        <span>{filter.label}</span>
        <select {...commonProps}>
          <option value="">Все</option>
          {filter.relation
            ? (relationOptions[filter.name] ?? []).map((option) => (
                <option value={String(option.id)} key={String(option.id)}>
                  {String(
                    readPath(option, filter.relation!.labelPath) ?? option.id,
                  )}
                </option>
              ))
            : (filter.options ?? []).map((option) => {
                const value =
                  typeof option === "string" ? option : option.value;
                const label =
                  typeof option === "string" ? labelValue(option) : option.label;
                return (
                  <option value={value} key={value}>
                    {label}
                  </option>
                );
              })}
        </select>
      </label>
    );
  }

  function renderFormField(field: Field) {
    if (field.relation) {
      return (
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
            required={field.required !== false}
          >
            <option value="">{field.relation.placeholder}</option>
            {(relationOptions[field.name] ?? []).map((option) => (
              <option value={String(option.id)} key={String(option.id)}>
                {String(readPath(option, field.relation!.labelPath) ?? option.id)}
              </option>
            ))}
          </select>
        </label>
      );
    }

    if (field.options) {
      return (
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
            required={field.required !== false}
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
      );
    }

    return (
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
          required={field.required !== false}
        />
      </label>
    );
  }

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
        </div>
      </div>

      {filters.length > 0 && (
        <div className="card grid items-end gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {filters.map(renderFilter)}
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
      )}

      {canWrite ? (
        <form
          onSubmit={submit}
          className="card grid items-end gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {fields.map(renderFormField)}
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
          <p className="p-4 text-sm text-slate-500">
            Данные не найдены. Измените поисковый запрос или сбросьте фильтры.
          </p>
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
