"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

const FINAL_STATUSES = new Set(["COMPLETED", "EXPIRED", "CANCELLED"]);

export function SessionAutoRefresh({
  status,
  intervalMs = 5000,
}: {
  status: string;
  intervalMs?: number;
}) {
  const router = useRouter();
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const isActive = !FINAL_STATUSES.has(status);

  useEffect(() => {
    if (!isActive) return;

    const timer = window.setInterval(() => {
      router.refresh();
      setLastUpdatedAt(new Date());
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [intervalMs, isActive, router]);

  if (!isActive) {
    return (
      <span className="badge">
        Автообновление остановлено: сессия завершена
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded border border-blue-100 bg-blue-50 px-3 py-1 text-sm text-blue-800">
      <RefreshCw className="h-4 w-4 animate-spin" />
      Автообновление каждые {Math.round(intervalMs / 1000)} сек.
      {lastUpdatedAt && (
        <span className="text-blue-600">
          Последнее: {lastUpdatedAt.toLocaleTimeString("ru-RU")}
        </span>
      )}
    </span>
  );
}
