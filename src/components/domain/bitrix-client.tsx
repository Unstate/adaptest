"use client";

import { useState } from "react";
import { Loader2, PlugZap } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";

export default function BitrixClient() {
  const [checking, setChecking] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  async function check() {
    setChecking(true);
    try {
      const response = await fetch("/api/integrations/bitrix/check", {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Проверка не выполнена");
      setToast({ type: "success", message: data.message });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Ошибка проверки соединения",
      });
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <h1 className="text-2xl font-semibold">Интеграция с Bitrix</h1>
      <div className="card space-y-3 p-4">
        <p className="text-sm text-slate-700">
          Интеграция с CRM Bitrix реализована через импорт и экспорт данных
          установленного формата в рамках тестового контура.
        </p>
        <input
          className="input"
          placeholder="Mock webhook URL"
          disabled={checking}
        />
        <div className="flex flex-wrap gap-2">
          <a
            className="btn secondary"
            href="data:text/csv;charset=utf-8,company_name,vacancy_title,specialization,level,candidate_full_name,candidate_email,candidate_phone,resume,status"
            download="bitrix-import-template.csv"
          >
            Скачать шаблон импорта
          </a>
          <a className="btn secondary" href="/api/analytics/export.csv">
            Экспорт для CRM
          </a>
          <button
            className="btn"
            onClick={check}
            disabled={checking}
            type="button"
          >
            {checking ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlugZap className="h-4 w-4" />
            )}
            Проверить соединение
          </button>
        </div>
      </div>
    </div>
  );
}
