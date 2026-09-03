"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  ABS_DECO,
  MIRROR,
  MUSCLES,
  MUSCLE_PATHS,
  SILHOUETTE,
} from "@/lib/domain/muscles";
import {
  colorFor,
  readiness,
  statusOf,
  STATUS_LABEL,
} from "@/lib/domain/recovery";
import { INJURY_AREAS, type HealthProfile } from "@/lib/domain/health";
import type { MuscleKey, Session, Settings } from "@/lib/domain/types";
import { agoStr, cn } from "@/lib/utils";

interface TipState {
  key: MuscleKey;
  x: number;
  y: number;
}

export function BodyMap({
  view,
  sessions,
  settings,
  now,
  dark,
  selected,
  onSelect,
  className,
  health,
}: {
  view: "front" | "back";
  sessions: Session[];
  settings: Settings;
  now: number;
  dark: boolean;
  selected?: MuscleKey[];
  onSelect?: (k: MuscleKey) => void;
  className?: string;
  health?: HealthProfile;
}) {
  const [tip, setTip] = useState<TipState | null>(null);
  const paths = MUSCLE_PATHS[view];
  const injured = new Set<MuscleKey>();
  if (health) {
    for (const id of health.injuries) {
      INJURY_AREAS.find((i) => i.id === id)?.muscles.forEach((m) =>
        injured.add(m)
      );
    }
  }

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox="0 0 220 470"
        role="img"
        aria-label={`${view === "front" ? "Front" : "Back"} body recovery map`}
        className="mx-auto block h-auto w-full max-w-[240px] overflow-visible"
      >
        {/* silhouette */}
        <g aria-hidden="true">
          {SILHOUETTE.circles.map((c, i) => (
            <g key={i}>
              <circle cx={c.cx} cy={c.cy} r={c.r} fill="var(--sil)" />
              {c.mirror && (
                <circle
                  cx={c.cx}
                  cy={c.cy}
                  r={c.r}
                  fill="var(--sil)"
                  transform={MIRROR}
                />
              )}
            </g>
          ))}
          {SILHOUETTE.paths.map((p, i) => (
            <g key={i}>
              <path d={p.d} fill="var(--sil)" />
              {p.mirror && <path d={p.d} fill="var(--sil)" transform={MIRROR} />}
            </g>
          ))}
          <path d={SILHOUETTE.foot.d} fill="var(--sil-2)" />
          <path d={SILHOUETTE.foot.d} fill="var(--sil-2)" transform={MIRROR} />
        </g>

        {/* muscles */}
        {(Object.keys(paths) as MuscleKey[]).map((key) => {
          const defs = paths[key];
          if (!defs) return null;
          const r = readiness(key, sessions, settings, now);
          const col = colorFor(r.pct, dark);
          const isSel = selected?.includes(key);
          const label = `${MUSCLES[key].name}: ${
            STATUS_LABEL[statusOf(r.pct)]
          }, ${Math.round(r.pct)} percent recovered`;
          return (
            <g
              key={key}
              role="button"
              tabIndex={0}
              aria-label={label}
              aria-pressed={onSelect ? !!isSel : undefined}
              className={cn(
                "mg",
                isSel && "mg-selected",
                injured.has(key) && "mg-injured",
                r.pct < 45 && "animate-recover-pulse"
              )}
              onClick={() => onSelect?.(key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect?.(key);
                }
              }}
              onPointerEnter={(e) => setTip({ key, x: e.clientX, y: e.clientY })}
              onPointerMove={(e) => setTip({ key, x: e.clientX, y: e.clientY })}
              onPointerLeave={() => setTip(null)}
              // keyboard parity: tabbing to a muscle shows the same tooltip a
              // hover does, anchored to the shape's own box
              onFocus={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                setTip({ key, x: box.right, y: box.top + box.height / 2 });
              }}
              onBlur={() => setTip(null)}
            >
              {defs.map((p, i) => (
                <g key={i}>
                  <path className="m" d={p.d} fill={col} />
                  {p.mirror && (
                    <path className="m" d={p.d} fill={col} transform={MIRROR} />
                  )}
                </g>
              ))}
              {view === "front" && key === "abs" && (
                <path className="deco" d={ABS_DECO} />
              )}
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-center font-mono text-[11px] uppercase tracking-[0.3em] text-muted2">
        {view}
      </p>

      {tip &&
        typeof document !== "undefined" &&
        createPortal(
          <MapTooltip tip={tip} sessions={sessions} settings={settings} now={now} dark={dark} />,
          document.body
        )}
    </div>
  );
}

function MapTooltip({
  tip,
  sessions,
  settings,
  now,
  dark,
}: {
  tip: TipState;
  sessions: Session[];
  settings: Settings;
  now: number;
  dark: boolean;
}) {
  const r = readiness(tip.key, sessions, settings, now);
  const col = colorFor(r.pct, dark);
  const width = 200;
  const x = Math.min(tip.x + 16, (typeof window !== "undefined" ? window.innerWidth : 1200) - width - 12);
  const y = Math.max(tip.y - 120, 12);
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-[80] w-[200px] rounded-xl border border-line-strong bg-surface p-3.5 shadow-lift"
      style={{ left: x, top: y }}
    >
      <p className="text-sm font-bold">{MUSCLES[tip.key].name}</p>
      <span
        className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
        style={{ background: `${col}22`, color: col }}
      >
        {STATUS_LABEL[statusOf(r.pct)]}
      </span>
      <div className="mt-2 space-y-1 text-xs text-muted">
        <p className="flex justify-between">
          <span>Recovery</span>
          <b className="font-semibold text-ink">{Math.round(r.pct)}%</b>
        </p>
        <p className="flex justify-between">
          <span>Last trained</span>
          <b className="font-semibold text-ink">{agoStr(r.last, now)}</b>
        </p>
        {r.pct < 100 && (
          <p className="flex justify-between">
            <span>Ready in</span>
            <b className="font-semibold text-ink">~{Math.ceil(r.remainH)}h</b>
          </p>
        )}
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface3">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${r.pct}%`, background: col }}
        />
      </div>
    </div>
  );
}

export function MapLegend() {
  const items = [
    ["Fatigued", "var(--danger)"],
    ["Recovering", "var(--warn)"],
    ["Almost ready", "#eab308"],
    ["Ready", "var(--ok)"],
  ] as const;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-line pt-4">
      {items.map(([label, color]) => (
        <span key={label} className="flex items-center gap-2 text-xs text-muted">
          <i
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: color, boxShadow: `0 0 8px ${color}` }}
          />
          {label}
        </span>
      ))}
    </div>
  );
}
