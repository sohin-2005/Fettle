"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Database,
  Download,
  FileSpreadsheet,
  Moon,
  Search,
  Sun,
  Timer,
  UserRound,
  Zap,
} from "lucide-react";
import { NAV_ITEMS } from "./nav";
import { Kbd } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useTheme } from "@/lib/state/theme";
import { useApp } from "@/lib/state/store";
import { BACKUP_FILENAME, CSV_FILENAME } from "@/lib/constants";
import { cn, downloadFile, sessionsToCsv } from "@/lib/utils";

interface Action {
  id: string;
  group: "Navigate" | "Actions";
  label: string;
  keywords: string;
  icon: React.ReactNode;
  hint?: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onStartTimer,
  onOpenAccount,
}: {
  open: boolean;
  onClose: () => void;
  onStartTimer: () => void;
  onOpenAccount: () => void;
}) {
  const router = useRouter();
  const { resolved, toggle } = useTheme();
  const { openLog, loadDemo, sessions, exportJson } = useApp();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const actions = useMemo<Action[]>(() => {
    const nav: Action[] = NAV_ITEMS.map((n) => ({
      id: `nav-${n.href}`,
      group: "Navigate",
      label: n.label,
      keywords: `go page ${n.label}`,
      icon: <n.icon size={15} />,
      hint: n.shortcut,
      run: () => router.push(n.href),
    }));
    const acts: Action[] = [
      {
        id: "log",
        group: "Actions",
        label: "Log workout…",
        keywords: "log session workout add train new",
        icon: <Zap size={15} />,
        hint: "L",
        run: () => openLog(),
      },
      {
        id: "timer",
        group: "Actions",
        label: "Start rest timer",
        keywords: "rest timer countdown break sets pause",
        icon: <Timer size={15} />,
        hint: "R",
        run: onStartTimer,
      },
      {
        id: "account",
        group: "Actions",
        label: "Account & cloud sync",
        keywords: "sign in login account sync supabase cloud email",
        icon: <UserRound size={15} />,
        run: onOpenAccount,
      },
      {
        id: "theme",
        group: "Actions",
        label: `Switch to ${resolved === "dark" ? "light" : "dark"} mode`,
        keywords: "theme dark light mode toggle appearance",
        icon: resolved === "dark" ? <Sun size={15} /> : <Moon size={15} />,
        hint: "T",
        run: toggle,
      },
      {
        id: "csv",
        group: "Actions",
        label: "Export history as CSV",
        keywords: "export csv download spreadsheet history",
        icon: <FileSpreadsheet size={15} />,
        run: () => {
          downloadFile(CSV_FILENAME, sessionsToCsv(sessions), "text/csv");
          toast("CSV exported");
        },
      },
      {
        id: "json",
        group: "Actions",
        label: "Export backup (JSON)",
        keywords: "export backup json save data",
        icon: <Download size={15} />,
        run: () => {
          downloadFile(BACKUP_FILENAME, exportJson(), "application/json");
          toast("Backup exported");
        },
      },
      {
        id: "demo",
        group: "Actions",
        label: "Load demo data",
        keywords: "demo sample data example seed",
        icon: <Database size={15} />,
        run: () => {
          loadDemo();
          toast("Demo data loaded");
        },
      },
    ];
    return [...nav, ...acts];
  }, [router, resolved, toggle, openLog, loadDemo, sessions, exportJson, toast, onStartTimer, onOpenAccount]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.keywords.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const runAction = (a: Action) => {
    onClose();
    a.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && filtered[active]) {
      e.preventDefault();
      runAction(filtered[active]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  if (typeof document === "undefined") return null;

  let lastGroup: string | null = null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="relative w-full max-w-[560px] overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-lift"
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search size={16} className="flex-none text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search…"
                aria-label="Search commands"
                className="h-[52px] w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-muted2"
              />
              <Kbd>esc</Kbd>
            </div>
            <ul
              ref={listRef}
              role="listbox"
              aria-label="Commands"
              className="max-h-[320px] overflow-y-auto p-2"
            >
              {filtered.length === 0 && (
                <li className="px-4 py-8 text-center text-[13.5px] text-muted">
                  No results for “{query}”
                </li>
              )}
              {filtered.map((a, i) => {
                const showGroup = a.group !== lastGroup;
                lastGroup = a.group;
                return (
                  <li key={a.id} role="option" aria-selected={i === active}>
                    {showGroup && (
                      <p className="px-3 pb-1 pt-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted2">
                        {a.group}
                      </p>
                    )}
                    <button
                      onClick={() => runAction(a)}
                      onMouseMove={() => setActive(i)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition-colors",
                        i === active ? "bg-surface2 text-ink" : "text-muted"
                      )}
                    >
                      <span className={cn("flex-none", i === active && "text-brand")}>
                        {a.icon}
                      </span>
                      <span className="flex-1">{a.label}</span>
                      {a.hint && (
                        <span className="flex gap-1">
                          {a.hint.split(" ").map((k) => (
                            <Kbd key={k}>{k}</Kbd>
                          ))}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-muted2">
              <span className="flex items-center gap-1.5">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> navigate
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>↵</Kbd> select
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
