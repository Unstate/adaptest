"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogIn } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const nextErrors: Record<string, string> = {};
    if (!String(formData.get("email") ?? "").trim()) {
      nextErrors.email = "Email: заполните поле";
    }
    if (!String(formData.get("password") ?? "").trim()) {
      nextErrors.password = "Пароль: заполните поле";
    }
    setFieldErrors(nextErrors);

    try {
      if (Object.keys(nextErrors).length > 0) {
        throw new Error("Проверьте поля формы");
      }
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      if (!response.ok)
        throw new Error((await response.json()).error || "Ошибка входа");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка входа");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <form
        onSubmit={submit}
        noValidate
        className="card w-full max-w-sm space-y-4 p-6"
      >
        <h1 className="text-xl font-semibold">Вход в АдапТест</h1>
        <input
          className="input"
          name="email"
          placeholder="Email"
          defaultValue="manager@adaptest.local"
          disabled={loading}
          aria-invalid={Boolean(fieldErrors.email)}
          onChange={() =>
            setFieldErrors((current) => ({ ...current, email: "" }))
          }
        />
        <p className="field-error">{fieldErrors.email}</p>
        <input
          className="input"
          name="password"
          type="password"
          placeholder="Пароль"
          defaultValue="password123"
          disabled={loading}
          aria-invalid={Boolean(fieldErrors.password)}
          onChange={() =>
            setFieldErrors((current) => ({ ...current, password: "" }))
          }
        />
        <p className="field-error">{fieldErrors.password}</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn w-full" disabled={loading} type="submit">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          Войти
        </button>
      </form>
    </main>
  );
}
