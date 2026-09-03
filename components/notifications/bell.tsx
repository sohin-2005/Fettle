"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Apple,
  Bell,
  CheckCheck,
  CheckCircle2,
  Pill,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/state/store";
import { generateNotifications, type Notif } from "@/lib/domain/health";
import { cn } from "@/lib/utils";

const READ_KEY = "fettle.notifs.read";

const kindIcon: Record<Notif["kind"], React.ReactNode> = {
  plan: <Sparkles size={15} className="text-brand" />,
  ready: <CheckCircle2 size={15} className="text-ok" />,
  nutrition: <Apple size={15} className="text-ok" />,
  supplement: <Pill size={15} className="text-brand2" />,
  caution: <AlertTriangle size={15} className="text-warn" />,
};

export function NotificationsBell() {
  const { sessions, settings, health, now, hydrated } = useApp();
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem(READ_KEY) ?? "[]");
      if (Array.isArray(r)) setRead(new Set(r));
    } catch {}
  }, []);

  const notifs = useMemo(
    () =>
      hydrated
        ? generateNotifications({ sessions, settings, health, now })
        : [],
    [sessions, settings, health, now, hydrated]
  );

  const unread = notifs.filter((n) => !read.has(n.id)).length;

  const markAll = () => {
    const next = new Set(read);
    notifs.forEach((n) => next.add(n.id));
    setRead(next);
    try {
      localStorage.setItem(READ_KEY, JSON.stringify(Array.from(next).slice(-200)));
    } catch {}
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={17} />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 font-mono text-[9.5px] font-bold text-white shadow-[0_0_8px_rgb(var(--danger-rgb)/0.6)]"
            >
              {unread}
            </motion.span>
          )}
        </AnimatePresence>
      </Button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              role="dialog"
              aria-label="Notifications"
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="absolute right-0 z-50 mt-2 w-[340px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-lift"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted">
                  Today for you
                </p>
                {unread > 0 && (
                  <button
                    onClick={markAll}
                    className="flex items-center gap-1 text-[11.5px] font-semibold text-brand transition-colors hover:text-brand2"
                  >
                    <CheckCheck size={13} /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-[380px] overflow-y-auto p-2">
                {notifs.length === 0 ? (
                  <p className="px-4 py-8 text-center text-[13px] text-muted">
                    Log a session and set up your health profile — daily tips
                    land here.
                  </p>
                ) : (
                  notifs.map((n, i) => (
                    <motion.div
                      key={n.id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={cn(
                        "flex gap-3 rounded-xl p-3 transition-colors",
                        read.has(n.id) ? "opacity-55" : "bg-surface2"
                      )}
                    >
                      <span className="mt-0.5 flex-none">{kindIcon[n.kind]}</span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold leading-tight">
                          {n.title}
                        </p>
                        <p className="mt-1 text-[12px] leading-relaxed text-muted">
                          {n.body}
                        </p>
                      </div>
                      {!read.has(n.id) && (
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-2 w-2 flex-none rounded-full bg-brand"
                        />
                      )}
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
