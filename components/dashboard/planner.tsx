"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { CalendarClock, CalendarRange, MoonStar } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { useApp } from "@/lib/store";
import { SPLITS, SPLIT_MUSCLES } from "@/lib/muscles";
import { splitScores } from "@/lib/recovery";
import { MUSCLES, MUSCLE_KEYS } from "@/lib/muscles";
import { colorFor, readiness } from "@/lib/recovery";
import { useTheme } from "@/components/theme";
import type { Session, SplitKey } from "@/lib/types";
import { cn } from "@/lib/utils";

const SPLIT_STYLE: Record<SplitKey, string> = {
  push: "border-brand/40 bg-brand/10 text-brand",
  pull: "border-brand2/40 bg-brand2/10 text-brand2",
  legs: "border-warn/40 bg-warn/10 text-warn",
  core: "border-ok/40 bg-ok/10 text-ok",
};

/** Simulates recovery forward to auto-plan the next 7 days. */
export function PlannerCard() {
  const { sessions, settings, now } = useApp();

  const days = useMemo(() => {
    const sim: Session[] = [...sessions];
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const out: { ts: number; split: SplitKey | null }[] = [];
    for (let i = 1; i <= 7; i++) {
      const ts = start.getTime() + i * 864e5 + 17 * 36e5; // ~5pm each day
      const scores = splitScores(sim, settings, ts);
      const order = (["push", "pull", "legs"] as SplitKey[]).sort(
        (a, b) => scores[b] - scores[a]
      );
      const best = order[0];
      if (scores[best] >= 80) {
        out.push({ ts, split: best });
        sim.push({
          id: `sim-${i}`,
          ts,
          muscles: SPLIT_MUSCLES[best],
          intensity: "moderate",
        });
      } else {
        out.push({ ts, split: null });
      }
    }
    return out;
  }, [sessions, settings, now]);

  if (!sessions.length) return null;

  return (
    <Card>
      <CardHeader icon={<CalendarClock size={13} />} title="Auto-planned week" />
      <CardBody>
        <p className="mb-3.5 text-[12.5px] leading-relaxed text-muted">
          Simulated from your recovery windows — what your next 7 days could look
          like if you follow the readiness signal.
        </p>
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d, i) => {
            const date = new Date(d.ts);
            return (
              <motion.div
                key={d.ts}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.06, duration: 0.35 }}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-center",
                  d.split ? SPLIT_STYLE[d.split] : "border-line bg-surface2 text-muted2"
                )}
              >
                <span className="font-mono text-[9.5px] uppercase tracking-wider opacity-80">
                  {date.toLocaleDateString(undefined, { weekday: "short" })}
                </span>
                {d.split ? (
                  <span className="text-[11px] font-extrabold leading-tight">
                    {SPLITS[d.split].name.split(" ")[0]}
                  </span>
                ) : (
                  <MoonStar size={13} aria-label="Rest day" />
                )}
              </motion.div>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}

/** When each fatigued muscle comes back online. */
export function ForecastCard() {
  const { sessions, settings, now } = useApp();
  const { resolved } = useTheme();
  const dark = resolved === "dark";

  const upcoming = useMemo(
    () =>
      MUSCLE_KEYS.map((k) => ({ k, r: readiness(k, sessions, settings, now) }))
        .filter((x) => x.r.pct < 100)
        .sort((a, b) => a.r.remainH - b.r.remainH)
        .slice(0, 6),
    [sessions, settings, now]
  );

  if (!sessions.length) return null;

  return (
    <Card>
      <CardHeader icon={<CalendarRange size={13} />} title="Recovery forecast" />
      <CardBody>
        {upcoming.length === 0 ? (
          <p className="py-3 text-center text-[13px] font-semibold text-ok">
            Every muscle group is fully recovered — pick anything.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {upcoming.map(({ k, r }, i) => {
              const readyAt = new Date(now + r.remainH * 36e5);
              const sameDay = readyAt.toDateString() === new Date(now).toDateString();
              const label = `${
                sameDay
                  ? "Today"
                  : readyAt.toLocaleDateString(undefined, { weekday: "short" })
              } ~${readyAt.toLocaleTimeString(undefined, {
                hour: "numeric",
                minute: "2-digit",
              })}`;
              const col = colorFor(r.pct, dark);
              return (
                <motion.li
                  key={k}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 + i * 0.05 }}
                  className="grid grid-cols-[96px_1fr_auto] items-center gap-3 text-[12.5px]"
                >
                  <span className="truncate font-semibold">{MUSCLES[k].name}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-surface2">
                    <motion.span
                      className="block h-full rounded-full"
                      style={{ background: col }}
                      initial={{ width: 0 }}
                      animate={{ width: `${r.pct}%` }}
                      transition={{ duration: 0.7, delay: 0.1 + i * 0.05 }}
                    />
                  </span>
                  <span className="whitespace-nowrap font-mono text-[11px] text-muted">
                    {label}
                  </span>
                </motion.li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
