"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { labelValue } from "@/lib/labels";

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "password" | "textarea" | "checkbox";
  options?: string[];
  required?: boolean;
  relation?: {
    endpoint: string;
    labelPath: string;
    placeholder: string;
  };
};

function readPath(item: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => {
    if (current && typeof current === "object") {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, item);
}

async function parseApiError(response: Response, fallback: string) {
  if (response.status === 403) return "Недостаточно прав для выполнения действия";
  if (response.status === 401) return "Сессия истекла. Войдите в систему заново";
  const body = await response.json().catch(() => null);
  return body?.detail || body?.error || fallback;
}

export function EntityEditForm({
  title = "Редактирование",
  endpoint,
  fields,
  initialValues,
  canWrite = true,
}: {
  title?: string;
  endpoint: string;
  fields: Field[];
  initialValues: Record<string, unknown>;
  canWrite?: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [relationOptions, setRelationOptions] = useState<
    Record<string, Record<string, unknown>[]>
  >({});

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
          setRelationOptions((current) => ({ ...current, [field.name]: [] }));
        }
      });
  }, [fields]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data: Record<string, unknown> = Object.fromEntries(
      new FormData(form).entries(),
    );

    for (const field of fields) {
      if (field.type === "checkbox") {
        data[field.name] = data[field.name] === "on";
      }
    }

    const emptyRequiredFields = fields.filter((field) => {
      if (field.required === false || field.type === "checkbox") return false;
      return !String(data[field.name] ?? "").trim();
    });

    setSaving(true);
    try {
      if (emptyRequiredFields.length > 0) {
        throw new Error(
          `Заполните обязательные поля: ${emptyRequiredFields
            .map((field) => field.label)
            .join(", ")}`,
        );
      }

      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(
          await parseApiError(response, "Не удалось сохранить изменения"),
        );
      }
      setToast({ type: "success", message: "Изменения сохранены" });
      router.refresh();
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка сохранения",
      });
    } finally {
      setSaving(false);
    }
  }

  if (!canWrite) {
    return (
      <section className="card p-4 text-sm text-slate-600">
        У вашей роли нет прав на редактирование этой записи.
      </section>
    );
  }

  return (
    <section className="card p-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <h2 className="mb-3 font-semibold">{title}</h2>
      <form
        onSubmit={submit}
        className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        {fields.map((field) => {
          const value = initialValues[field.name];
          if (field.type === "checkbox") {
            return (
              <label
                className="flex min-w-0 items-center gap-2 text-sm text-slate-600"
                key={field.name}
              >
                <input
                  name={field.name}
                  type="checkbox"
                  defaultChecked={Boolean(value)}
                  disabled={saving}
                />
                {field.label}
              </label>
            );
          }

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
                  defaultValue={String(value ?? "")}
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
                  defaultValue={String(value ?? "")}
                  disabled={saving}
                >
                  {field.options.map((option) => (
                    <option value={option} key={option}>
                      {labelValue(option)}
                    </option>
                  ))}
                </select>
              </label>
            );
          }

          if (field.type === "textarea") {
            return (
              <label
                className="flex min-w-0 flex-col gap-1 text-sm text-slate-600 sm:col-span-2 xl:col-span-3"
                key={field.name}
              >
                <span>{field.label}</span>
                <textarea
                  className="input min-h-24"
                  name={field.name}
                  defaultValue={String(value ?? "")}
                  disabled={saving}
                />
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
                defaultValue={String(value ?? "")}
                disabled={saving}
              />
            </label>
          );
        })}
        <button className="btn" disabled={saving} type="submit">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Сохранить
        </button>
      </form>
    </section>
  );
}
