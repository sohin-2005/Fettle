import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { MUSCLES } from "@/lib/domain/muscles";
import { guessSplit } from "@/lib/domain/recovery";
import type { Session } from "@/lib/domain/types";

/**
 * Join class names AND resolve Tailwind conflicts.
 *
 * clsx alone just concatenates, so `cn("w-full", "w-auto")` emitted both and
 * the winner was decided by stylesheet order rather than by intent — which is
 * why the history filters rendered full-width despite being passed `w-auto`.
 * twMerge makes the last class win, so a `className` prop always overrides the
 * component's own defaults.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function fmtDateFull(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * `now` is injected rather than read from `Date.now()` so this string is
 * driven by the store's ticking clock — it stays in lockstep with the
 * readiness percentage rendered next to it.
 */
export function agoStr(ts: number | null, now: number = Date.now()): string {
  if (!ts) return "Never trained";
  const h = (now - ts) / 36e5;
  if (h < 1) return "Just now";
  if (h < 24) return `${Math.floor(h)}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Local-time value for an `<input type="datetime-local">`. */
export function nowLocalInput(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  // Firefox only triggers the download for an anchor that is in the document,
  // and revoking the object URL synchronously aborts the write.
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function sessionsToCsv(sessions: Session[]): string {
  const header = "date,time,split,muscles,intensity,note";
  const rows = [...sessions]
    .sort((a, b) => b.ts - a.ts)
    .map((s) => {
      const d = new Date(s.ts);
      const cells = [
        d.toLocaleDateString(),
        d.toLocaleTimeString(),
        guessSplit(s.muscles),
        s.muscles.map((k) => MUSCLES[k].name).join(" · "),
        s.intensity,
        s.note ?? "",
      ];
      return cells
        .map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c))
        .join(",");
    });
  return [header, ...rows].join("\n");
}
