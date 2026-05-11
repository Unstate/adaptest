"use client";

import { CheckCircle2, XCircle } from "lucide-react";

export type ToastState = {
  type: "success" | "error";
  message: string;
} | null;

export function Toast({
  toast,
  onClose,
}: {
  toast: ToastState;
  onClose: () => void;
}) {
  if (!toast) return null;

  const Icon = toast.type === "success" ? CheckCircle2 : XCircle;
  const tone =
    toast.type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-red-200 bg-red-50 text-red-900";

  return (
    <div
      className={`fixed right-5 top-5 z-50 flex max-w-md items-start gap-3 rounded-md border px-4 py-3 text-sm shadow-lg ${tone}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{toast.message}</div>
      <button
        className="rounded px-1 text-current opacity-70 hover:bg-white/60 hover:opacity-100"
        onClick={onClose}
        type="button"
      >
        Закрыть
      </button>
    </div>
  );
}
