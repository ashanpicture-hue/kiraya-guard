"use client";

import * as React from "react";
import { CheckCircle2, AlertTriangle } from "@/components/icons";
import { cn } from "@/lib/utils";

type ToastKind = "default" | "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  description?: string;
  kind: ToastKind;
}

type Listener = (items: ToastItem[]) => void;

let counter = 0;
let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l([...toasts]));
}

function pushToast(message: string, kind: ToastKind = "default", description?: string) {
  const id = ++counter;
  toasts = [...toasts, { id, message, description, kind }];
  emit();
  if (typeof window !== "undefined") {
    window.setTimeout(() => {
      toasts = toasts.filter((t) => t.id !== id);
      emit();
    }, 3600);
  }
}

export const toast = Object.assign(
  (message: string, opts?: { description?: string }) =>
    pushToast(message, "default", opts?.description),
  {
    success: (message: string, opts?: { description?: string }) =>
      pushToast(message, "success", opts?.description),
    error: (message: string, opts?: { description?: string }) =>
      pushToast(message, "error", opts?.description),
  }
);

export function Toaster() {
  const [items, setItems] = React.useState<ToastItem[]>([]);

  React.useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-20 sm:bottom-5 end-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            "pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg text-sm bg-white kg-animate-pop",
            item.kind === "error"
              ? "border-[#9e2a2b]/30 text-[#7c1d1e]"
              : item.kind === "success"
              ? "border-[#0f3d2e]/25 text-[#0f3d2e]"
              : "border-[var(--border-hairline)] text-[var(--ink-primary)]"
          )}
        >
          {item.kind === "success" && (
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-[#0f3d2e]" aria-hidden="true" />
          )}
          {item.kind === "error" && (
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-[#9e2a2b]" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-semibold leading-snug">{item.message}</div>
            {item.description && (
              <p className="mt-0.5 text-xs text-[var(--ink-muted)] leading-relaxed">
                {item.description}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
