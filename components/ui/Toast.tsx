"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

type Toast = { id: number; tone: "success" | "error"; text: string };
const ToastContext = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

/** Confirme chaque action (« Annonce publiée ») ou signale son échec. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((text: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list.slice(-2), { id, tone, text }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), tone === "error" ? 8000 : 4000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-[200] flex flex-col items-center gap-2">
        {toasts.map((t) => (
          <p key={t.id} className={`flex animate-fade-in items-center gap-3 rounded-full px-5 py-3 text-[15px] font-medium text-white shadow-[0_12px_32px_-8px_rgba(17,20,61,0.45)] ${t.tone === "error" ? "bg-[var(--danger)]" : "bg-[var(--navy)]"}`}>
            <Icon name={t.tone === "error" ? "danger" : "tick"} variant="Bold" size={21} />
            {t.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
