"use client";

import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";

export default function ImportClient() {
  const [result, setResult] = useState<any>();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/import/candidates", {
        method: "POST",
        body: new FormData(event.currentTarget),
      });
      const data = await response.json();
      setResult(data);
      if (!response.ok) throw new Error(data.error ?? "Импорт не выполнен");
      setToast({
        type: "success",
        message: `Импорт завершен. Успешных строк: ${data.success} из ${data.total}.`,
      });
    } catch (error) {
      setToast({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка импорта",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <h1 className="text-2xl font-semibold">Импорт CSV/XLSX</h1>
      <div className="card space-y-3 p-4">
        <p className="text-sm text-slate-700">
          Формат:
          company_name,vacancy_title,specialization,level,candidate_full_name,candidate_email,candidate_phone,resume,status
        </p>
        <a
          className="btn secondary"
          href="data:text/csv;charset=utf-8,company_name,vacancy_title,specialization,level,candidate_full_name,candidate_email,candidate_phone,resume,status"
          download="adaptest-template.csv"
        >
          Скачать шаблон CSV
        </a>
      </div>
      <form onSubmit={submit} className="card space-y-3 p-4">
        <input
          className="input"
          name="file"
          type="file"
          accept=".csv,.xlsx"
          disabled={loading}
        />
        <button className="btn" disabled={loading} type="submit">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          Импортировать
        </button>
      </form>
      {result && (
        <pre className="card overflow-auto p-4 text-sm">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}
