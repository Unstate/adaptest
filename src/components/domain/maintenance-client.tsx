"use client";

import { useState } from "react";
import { DatabaseBackup, Loader2 } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";

export function MaintenanceClient() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  async function runBackupCheck() {
    setLoading(true);
    try {
      const response = await fetch("/api/maintenance/backup-check", {
        method: "POST",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          response.status === 403
            ? "Недостаточно прав для выполнения действия"
            : result?.error || "Ошибка проверки резервного копирования",
        );
      }
      setToast({ type: "success", message: result.message });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Ошибка проверки резервного копирования",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card space-y-4 p-4">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div>
        <h2 className="font-semibold">Проверка резервного копирования</h2>
        <p className="mt-1 text-sm text-slate-600">
          В опытной версии системы резервное копирование имитируется. Результат
          проверки фиксируется в журнале событий.
        </p>
      </div>
      <button
        className="btn"
        disabled={loading}
        onClick={runBackupCheck}
        type="button"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <DatabaseBackup className="h-4 w-4" />
        )}
        Проверить резервное копирование
      </button>
    </div>
  );
}
