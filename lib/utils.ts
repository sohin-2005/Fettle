import { clsx, type ClassValue } from "clsx";
import { MUSCLES } from "./muscles";
import { guessSplit } from "./recovery";
import type { Session } from "./types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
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

export function agoStr(ts: number | null): string {
  if (!ts) return "Never trained";
  const h = (Date.now() - ts) / 36e5;
  if (h < 1) return "Just now";
  if (h < 24) return `${Math.floor(h)}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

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
  a.click();
  URL.revokeObjectURL(url);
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
