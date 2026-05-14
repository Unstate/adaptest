"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";
import { labelValue } from "@/lib/labels";
import { formatRussianPhone, isRussianPhone } from "@/lib/phone";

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
    currentLabel?: string;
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
  writeRolesLabel,
}: {
  title?: string;
  endpoint: string;
  fields: Field[];
  initialValues: Record<string, unknown>;
  canWrite?: boolean;
  writeRolesLabel?: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(initialValues).map(([key, value]) => [
        key,
        String(value ?? ""),
      ]),
    ),
  );
  const [relationOptions, setRelationOptions] = useState<
    Record<string, Record<string, unknown>[]>
  >({});

  useEffect(() => {
    setFieldValues(
      Object.fromEntries(
        Object.entries(initialValues).map(([key, value]) => [
          key,
          String(value ?? ""),
        ]),
      ),
    );
  }, [initialValues]);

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
            [field.name]: Array.isArray(data) ? data : data.items,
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
    normalizePhoneFields(data);

    const nextErrors = validateFormData(data);
    setErrors(nextErrors);

    setSaving(true);
    try {
      if (Object.keys(nextErrors).length > 0) {
        throw new Error("Проверьте поля формы");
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
      setErrors({});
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

  function validateFormData(data: Record<string, unknown>) {
    const nextErrors: Record<string, string> = {};
    for (const field of fields) {
      if (field.type === "checkbox") continue;
      const value = String(data[field.name] ?? "").trim();
      if (field.required !== false && !value) {
        nextErrors[field.name] = `${field.label}: заполните поле`;
        continue;
      }
      if (!value) continue;
      if (
        ["name", "title"].includes(field.name) &&
        (value.length < 3 || value.length > 20)
      ) {
        nextErrors[field.name] = `${field.label}: от 3 до 20 символов`;
      }
      if (field.name === "inn" && !/^\d+$/.test(value)) {
        nextErrors[field.name] = `${field.label}: только цифры`;
      }
      if (
        field.name === "contactPerson" &&
        !/^[А-Яа-яЁё\s-]{3,30}$/.test(value)
      ) {
        nextErrors[field.name] =
          `${field.label}: только русские буквы, от 3 до 30 символов`;
      }
      if (
        field.name.toLowerCase().includes("email") &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ) {
        nextErrors[field.name] =
          `${field.label}: используйте формат test@test.test`;
      }
      if (
        field.name.toLowerCase().includes("phone") &&
        !isRussianPhone(value)
      ) {
        nextErrors[field.name] =
          `${field.label}: используйте формат +7 910 692 56 70`;
      }
    }
    return nextErrors;
  }

  function normalizePhoneFields(data: Record<string, unknown>) {
    for (const field of fields) {
      if (!field.name.toLowerCase().includes("phone")) continue;
      const value = String(data[field.name] ?? "").trim();
      if (value) data[field.name] = formatRussianPhone(value);
    }
  }

  function formatPhoneInput(event: React.FocusEvent<HTMLInputElement>) {
    if (!event.currentTarget.value.trim()) return;
    event.currentTarget.value = formatRussianPhone(event.currentTarget.value);
    clearFieldError(event.currentTarget.name);
  }

  function formatPhoneChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (!event.currentTarget.value.trim()) {
      clearFieldError(event.currentTarget.name);
      return;
    }
    event.currentTarget.value = formatRussianPhone(event.currentTarget.value);
    clearFieldError(event.currentTarget.name);
  }

  function clearFieldError(name: string) {
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function updateFieldValue(name: string, value: string) {
    setFieldValues((current) => ({ ...current, [name]: value }));
    clearFieldError(name);
  }

  if (!canWrite) {
    return (
      <section className="card p-4 text-sm text-slate-600">
        Функционал не доступен для данной роли.
        {writeRolesLabel ? ` Доступен для ролей: ${writeRolesLabel}.` : ""}
      </section>
    );
  }

  return (
    <section className="card p-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <h2 className="mb-3 font-semibold">{title}</h2>
      <form
        onSubmit={submit}
        noValidate
        className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        {fields.map((field) => {
          const value = fieldValues[field.name] ?? "";
          const error = errors[field.name];
          const inputType =
            field.type ||
            (field.name.toLowerCase().includes("phone") ? "tel" : "text");
          if (field.type === "checkbox") {
            return (
              <label
                className="flex min-w-0 items-center gap-2 text-sm text-slate-600"
                key={field.name}
              >
                <input
                  name={field.name}
                  type="checkbox"
                  defaultChecked={value === "true"}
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
                  value={value}
                  disabled={saving}
                  aria-invalid={Boolean(error)}
                  onChange={(event) =>
                    updateFieldValue(field.name, event.target.value)
                  }
                  >
                    <option value="">{field.relation.placeholder}</option>
                    {Boolean(value) &&
                      !(relationOptions[field.name] ?? []).some(
                        (option) => String(option.id) === value,
                      ) && (
                        <option value={value}>
                          {field.relation.currentLabel ??
                            `Текущее значение: ${value}`}
                        </option>
                      )}
                    {(relationOptions[field.name] ?? []).map((option) => (
                    <option value={String(option.id)} key={String(option.id)}>
                      {String(
                        readPath(option, field.relation!.labelPath) ??
                          option.id,
                      )}
                    </option>
                  ))}
                </select>
                <p className="field-error">{error}</p>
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
                  value={value}
                  disabled={saving}
                  aria-invalid={Boolean(error)}
                  onChange={(event) =>
                    updateFieldValue(field.name, event.target.value)
                  }
                >
                  {field.options.map((option) => (
                    <option value={option} key={option}>
                      {labelValue(option)}
                    </option>
                  ))}
                </select>
                <p className="field-error">{error}</p>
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
                  aria-invalid={Boolean(error)}
                  onChange={() => clearFieldError(field.name)}
                />
                <p className="field-error">{error}</p>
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
                type={inputType}
                placeholder={
                  field.name.toLowerCase().includes("phone")
                    ? "+7 910 692 56 70"
                    : undefined
                }
                defaultValue={String(value ?? "")}
                disabled={saving}
                aria-invalid={Boolean(error)}
                onChange={
                  field.name.toLowerCase().includes("phone")
                    ? formatPhoneChange
                    : () => clearFieldError(field.name)
                }
                onBlur={
                  field.name.toLowerCase().includes("phone")
                    ? formatPhoneInput
                    : undefined
                }
              />
              <p className="field-error">{error}</p>
            </label>
          );
        })}
        <button className="btn mb-5 self-end" disabled={saving} type="submit">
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
