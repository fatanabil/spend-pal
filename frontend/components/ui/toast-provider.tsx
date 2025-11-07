"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils";

type ToastVariant = "default" | "success" | "error" | "info";

type Toast = {
  id: number;
  title: string;
  description?: string;
  variant?: ToastVariant;
};

type ToastContextValue = {
  pushToast: (toast: Omit<Toast, "id">) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timeouts = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const removeToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timeout = timeouts.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      timeouts.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      const toastWithId: Toast = { id, variant: "default", ...toast };

      setToasts((current) => [...current, toastWithId]);

      const timeout = setTimeout(() => removeToast(id), 4000);
      timeouts.current.set(id, timeout);
    },
    [removeToast]
  );

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[9999] flex w-full max-w-sm flex-col gap-3 sm:right-6 sm:top-6">
        {toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            onClick={() => removeToast(toast.id)}
            className={cn(
              "pointer-events-auto flex w-full flex-col gap-1 rounded-xl border p-4 text-left shadow-lg backdrop-blur transition hover:opacity-95",
              toast.variant === "success" &&
                "border-emerald-200/60 bg-emerald-50 text-emerald-900",
              toast.variant === "error" &&
                "border-rose-200/60 bg-rose-50 text-rose-900",
              toast.variant === "info" &&
                "border-sky-200/60 bg-sky-50 text-sky-900",
              toast.variant === "default" &&
                "border-border bg-card text-foreground"
            )}
          >
            <span className="font-semibold leading-tight">{toast.title}</span>
            {toast.description ? (
              <span className="text-sm text-muted-foreground">
                {toast.description}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

