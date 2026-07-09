"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  title: string;
  tone: Tone;
}

interface ToastState {
  toast: (title: string, tone?: Tone) => void;
}

const ToastCtx = createContext<ToastState | null>(null);

export function useToast(): ToastState {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

let nextId = 1;

const icons: Record<Tone, React.ReactNode> = {
  success: <CheckCircle2 size={16} className="text-ok" />,
  error: <AlertTriangle size={16} className="text-danger" />,
  info: <Info size={16} className="text-brand2" />,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (title: string, tone: Tone = "success") => {
      const id = nextId++;
      setItems((prev) => [...prev.slice(-3), { id, title, tone }]);
      window.setTimeout(() => dismiss(id), 3200);
    },
    [dismiss]
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-[90] flex w-[320px] max-w-[calc(100vw-40px)] flex-col gap-2.5"
      >
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              role="status"
              layout
              initial={{ opacity: 0, x: 60, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className={cn(
                "pointer-events-auto flex items-center gap-3 rounded-xl border bg-surface px-4 py-3 shadow-lift",
                t.tone === "error" ? "border-danger/30" : "border-line-strong"
              )}
            >
              {icons[t.tone]}
              <p className="flex-1 text-[13.5px] font-semibold">{t.title}</p>
              <button
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
                className="text-muted2 transition-colors hover:text-ink"
              >
                <X size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
