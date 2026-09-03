"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/* ---------- vertical bars (weekly activity) ---------- */

export function Bars({
  data,
  className,
}: {
  data: { label: string; value: number; highlight?: boolean }[];
  className?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className={cn("grid items-end gap-2", className)} style={{ gridTemplateColumns: `repeat(${data.length},1fr)` }}>
      {data.map((d, i) => (
        <div key={i} className="flex h-full flex-col items-center justify-end gap-1.5" title={`${d.value}`}>
          <div className="relative h-[72px] w-full max-w-[26px] overflow-hidden rounded-lg bg-surface2">
            <motion.div
              className="absolute inset-x-0 bottom-0 rounded-lg bg-gradient-to-t from-[#6366f1] to-[#22d3ee]"
              initial={{ height: 0 }}
              animate={{ height: `${d.value === 0 ? 0 : Math.max(8, (d.value / max) * 100)}%` }}
              transition={{ duration: 0.8, delay: i * 0.04, ease: [0.3, 0.7, 0.3, 1] }}
            />
          </div>
          <span
            className={cn(
              "font-mono text-[10px] tracking-wide",
              d.highlight ? "font-semibold text-brand2" : "text-muted2"
            )}
          >
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- horizontal bars (volume by muscle) ---------- */

export function HBars({
  data,
}: {
  data: { label: string; value: number; color?: string }[];
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-2.5">
      {data.map((d, i) => (
        <div key={d.label} className="grid grid-cols-[110px_1fr_28px] items-center gap-3 text-[12.5px]">
          <span className="truncate text-muted">{d.label}</span>
          <div className="h-2 overflow-hidden rounded-full bg-surface2">
            <motion.div
              className="h-full rounded-full"
              style={{ background: d.color ?? "var(--brand)" }}
              initial={{ width: 0 }}
              animate={{ width: `${(d.value / max) * 100}%` }}
              transition={{ duration: 0.7, delay: i * 0.05, ease: [0.3, 0.7, 0.3, 1] }}
            />
          </div>
          <span className="text-right font-mono text-[11px] text-muted">{d.value}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- donut ---------- */

export function Donut({
  slices,
  centerLabel,
  centerValue,
}: {
  slices: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = Math.max(1, slices.reduce((a, s) => a + s.value, 0));
  let cum = 0;
  return (
    <div className="flex items-center gap-6">
      <div className="relative h-[132px] w-[132px] flex-none">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r="48" fill="none" stroke="var(--surface-2)" strokeWidth="13" />
          {slices.map((s) => {
            const frac = s.value / total;
            const offset = -cum;
            cum += frac;
            if (!s.value) return null;
            return (
              <motion.circle
                key={s.label}
                cx="60"
                cy="60"
                r="48"
                fill="none"
                stroke={s.color}
                strokeWidth="13"
                strokeLinecap="butt"
                pathLength={1}
                strokeDashoffset={offset}
                initial={{ strokeDasharray: "0 1" }}
                animate={{ strokeDasharray: `${Math.max(0.004, frac - 0.008)} ${1 - Math.max(0.004, frac - 0.008)}` }}
                transition={{ duration: 0.9, ease: [0.3, 0.7, 0.3, 1] }}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-mono text-xl font-semibold">{centerValue}</p>
            <p className="text-[10px] uppercase tracking-[0.15em] text-muted">{centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5 text-[13px]">
            <i aria-hidden="true" className="h-2.5 w-2.5 flex-none rounded-[4px]" style={{ background: s.color }} />
            <span className="flex-1 truncate text-muted">{s.label}</span>
            <span className="font-mono text-xs text-ink">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- area / trend ---------- */

export function AreaTrend({ values, labels }: { values: number[]; labels: string[] }) {
  const W = 340;
  const H = 110;
  const PAD = 6;
  // `pts[pts.length - 1]` below is unguarded, so an empty series would throw.
  if (!values.length) return null;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [
    PAD + (i * (W - PAD * 2)) / Math.max(1, values.length - 1),
    H - PAD - (v / max) * (H - PAD * 2),
  ]);
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${H - PAD} L${pts[0][0].toFixed(1)},${H - PAD} Z`;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" preserveAspectRatio="none" role="img" aria-label="Weekly session trend">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={area}
          fill="url(#areaFill)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.3 }}
        />
        <motion.path
          d={line}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="2.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, ease: [0.3, 0.7, 0.3, 1] }}
        />
        {pts.map((p, i) => (
          <motion.circle
            key={i}
            cx={p[0]}
            cy={p[1]}
            r="3"
            fill="var(--surface)"
            stroke="var(--brand)"
            strokeWidth="2"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5 + i * 0.06 }}
          />
        ))}
      </svg>
      <div className="mt-1 flex justify-between">
        {labels.map((l, i) => (
          <span key={i} className="font-mono text-[10px] text-muted2">{l}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- heatmap ---------- */

export function Heatmap({
  weeks,
  monthLabels,
}: {
  /** weeks[w][d] = intensity count for that day */
  weeks: number[][];
  monthLabels: (string | null)[];
}) {
  const max = Math.max(1, ...weeks.flat());
  return (
    <div className="min-w-0">
      {/*
        The grid and its month labels share ONE horizontal scroller. Previously
        the labels sat in their own non-scrolling row, so on a narrow screen
        their fixed 19px columns (16 of them) pushed the whole page sideways —
        and had the grid ever been scrolled, the labels would not have followed it.
      */}
      <div className="overflow-x-auto pb-1">
        <div className="w-max">
          <div className="flex gap-[5px]">
            {weeks.map((week, w) => (
              <div key={w} className="flex flex-col gap-[5px]">
                {week.map((count, d) => {
                  const alpha = count === 0 ? 0 : 0.25 + 0.75 * (count / max);
                  return (
                    <div
                      key={d}
                      title={count ? `${count} muscle groups trained` : "Rest day"}
                      className="h-3.5 w-3.5 rounded-[4px] border border-line"
                      style={{
                        background:
                          count === 0
                            ? "var(--surface-2)"
                            : `rgb(var(--brand-rgb) / ${alpha.toFixed(2)})`,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-[5px]">
            {monthLabels.map((m, i) => (
              <span
                key={i}
                className="w-[19px] flex-none font-mono text-[9.5px] text-muted2"
              >
                {m ?? ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10.5px] text-muted2">
        Less
        {[0, 0.25, 0.5, 0.75, 1].map((a) => (
          <i
            key={a}
            className="h-3 w-3 rounded-[3px] border border-line"
            style={{ background: a === 0 ? "var(--surface-2)" : `rgb(var(--brand-rgb) / ${a})` }}
          />
        ))}
        More
      </div>
    </div>
  );
}
