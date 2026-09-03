"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  Info,
  MoonStar,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/state/theme";
import { useApp } from "@/lib/state/store";
import { cautionsFor } from "@/lib/domain/health";
import { MUSCLES, SPLITS, SPLIT_MUSCLES } from "@/lib/domain/muscles";
import {
  colorFor,
  guessSplit,
  insights,
  readiness,
  suggest,
} from "@/lib/domain/recovery";
import type { Insight } from "@/lib/domain/types";
import { cn, fmtDate, fmtTime } from "@/lib/utils";

/* ---------- animated counter ---------- */

export function useCountUp(target: number, duration = 700): number {
  const [value, setValue] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setValue(target);
      return;
    }
    const from = prev.current;
    prev.current = target;
    const start = performance.now();
    let raf: number;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* ---------- KPI card ---------- */

export function KpiCard({
  icon,
  label,
  value,
  suffix,
  trend,
  trendLabel,
  delay = 0,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix?: string;
  trend?: number;
  trendLabel?: string;
  delay?: number;
}) {
  const display = useCountUp(value);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <Card hover className="p-5">
        <div className="flex items-start justify-between">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface2 text-brand">
            {icon}
          </span>
          {trend !== undefined && trend !== 0 && (
            <span
              className={cn(
                "flex items-center gap-1 text-xs font-bold",
                trend > 0 ? "text-ok" : "text-danger"
              )}
            >
              {trend > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {Math.abs(trend)}
              {suffix === "%" ? "pt" : ""}
            </span>
          )}
        </div>
        <p className="mt-3 font-mono text-[28px] font-semibold leading-none tracking-tight">
          {display}
          {suffix && <span className="text-lg text-muted">{suffix}</span>}
        </p>
        <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          {label}
        </p>
        {trendLabel && <p className="mt-0.5 text-[11px] text-muted2">{trendLabel}</p>}
      </Card>
    </motion.div>
  );
}

/* ---------- Today's Focus ---------- */

const RING_C = 2 * Math.PI * 52;

export function FocusCard() {
  const { sessions, settings, now, openLog, loadDemo, health } = useApp();
  const { resolved } = useTheme();
  const dark = resolved === "dark";
  const s = suggest(sessions, settings, now);
  const absPct = readiness("abs", sessions, settings, now).pct;
  const cautions =
    s.kind === "train" && health.completed
      ? cautionsFor(health, s.split).slice(0, 2)
      : [];

  return (
    <Card>
      {/*
        The glow is deliberately larger than the card and bleeds past its top-right
        corner, so it has to be clipped. It must NOT be clipped by the Card itself:
        `overflow-hidden` on the Card would leave 64px of hidden scrollable overflow,
        and focusing any button in here (the "Log …" CTA) makes the browser scroll
        that hidden box to reveal the focused child — permanently shoving the header
        and readiness ring 64px off the left edge. Clipping in a sibling layer that
        contains nothing focusable keeps the card itself un-scrollable.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl2"
      >
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand/10 blur-3xl" />
      </div>
      <CardHeader icon={<Sparkles size={13} />} title="Today's focus" />
      <CardBody className="flex flex-col items-center gap-6 sm:flex-row">
        {/* ring */}
        <div className="relative h-[128px] w-[128px] flex-none" aria-hidden="true">
          <svg viewBox="0 0 120 120" className="h-full w-full">
            <defs>
              <linearGradient id="focusRing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="var(--brand-2)" />
                <stop offset="100%" stopColor="var(--brand)" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" strokeWidth="9" />
            <motion.circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="url(#focusRing)"
              strokeWidth="9"
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              strokeDasharray={RING_C}
              initial={{ strokeDashoffset: RING_C }}
              animate={{ strokeDashoffset: RING_C * (1 - s.avg / 100) }}
              transition={{ duration: 1.1, ease: [0.3, 0.7, 0.3, 1] }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-mono text-[26px] font-semibold leading-none">
                {Math.round(s.avg)}%
              </p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.18em] text-muted">
                readiness
              </p>
            </div>
          </div>
        </div>

        {/*
          w-full matters on mobile: the parent is `flex-col items-center` there,
          and `align-items: center` sizes this column to its max-content width
          rather than stretching it — which pushed the blurb onto one long line
          and gave the whole page a horizontal scrollbar.
        */}
        <div className="w-full min-w-0 flex-1 text-center sm:text-left">
          {s.kind === "welcome" ? (
            <>
              <h3 className="text-[22px] font-extrabold tracking-tight">
                Welcome to <span className="gradient-text-animated">Fettle</span>
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                Log your first session or load a demo week to see the recovery
                map light up.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5 sm:justify-start">
                <Button variant="primary" size="sm" onClick={() => openLog()}>
                  <Zap size={14} /> Log first session
                </Button>
                <Button size="sm" onClick={loadDemo}>
                  Load demo week
                </Button>
              </div>
            </>
          ) : s.kind === "rest" ? (
            <>
              <h3 className="flex items-center justify-center gap-2 text-[22px] font-extrabold tracking-tight sm:justify-start">
                <MoonStar size={20} className="text-brand" /> Rest Day
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                Everything is still recovering. Sleep, eat, hydrate — growth
                happens now.
              </p>
              <SplitBars splitKey={s.split} dark={dark} />
            </>
          ) : (
            <>
              <h3 className="flex items-center justify-center gap-2 text-[22px] font-extrabold tracking-tight sm:justify-start">
                <Flame size={20} className="text-warn" /> {SPLITS[s.split].name}
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                {SPLITS[s.split].blurb}
              </p>
              <SplitBars splitKey={s.split} dark={dark} />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => openLog(SPLIT_MUSCLES[s.split])}
                >
                  <Zap size={14} /> Log {SPLITS[s.split].name.toLowerCase()}
                </Button>
                {absPct >= 100 && (
                  <span className="text-xs font-medium text-brand2">
                    + abs are fresh — add core work
                  </span>
                )}
              </div>
              {cautions.length > 0 && (
                <div className="mt-3.5 space-y-2">
                  {cautions.map((c) => (
                    <motion.p
                      key={c.source}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start gap-2 rounded-xl border border-warn/30 bg-warn/5 px-3.5 py-2.5 text-left text-[12px] leading-relaxed text-muted"
                    >
                      <AlertTriangle size={13} className="mt-0.5 flex-none text-warn" />
                      <span>
                        <b className="text-ink">{c.source}:</b> {c.text}
                      </span>
                    </motion.p>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

function SplitBars({ splitKey, dark }: { splitKey: keyof typeof SPLIT_MUSCLES; dark: boolean }) {
  const { sessions, settings, now } = useApp();
  return (
    <div className="mt-3.5 space-y-2">
      {SPLIT_MUSCLES[splitKey].map((k, i) => {
        const r = readiness(k, sessions, settings, now);
        const col = colorFor(r.pct, dark);
        return (
          <div key={k} className="grid grid-cols-[88px_1fr_40px] items-center gap-2.5 text-[12px]">
            <span className="truncate text-left text-muted">{MUSCLES[k].name}</span>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface2">
              <motion.div
                className="h-full rounded-full"
                style={{ background: col, boxShadow: `0 0 6px ${col}66` }}
                initial={{ width: 0 }}
                animate={{ width: `${r.pct}%` }}
                transition={{ duration: 0.8, delay: i * 0.06, ease: [0.3, 0.7, 0.3, 1] }}
              />
            </div>
            <span className="text-right font-mono text-[11px] text-muted">
              {Math.round(r.pct)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Insights ---------- */

const toneIcon: Record<Insight["tone"], React.ReactNode> = {
  warn: <AlertTriangle size={15} className="text-warn" />,
  info: <Info size={15} className="text-brand2" />,
  good: <TrendingUp size={15} className="text-ok" />,
};

export function InsightsCard() {
  const { sessions, settings, now } = useApp();
  const list = insights(sessions, settings, now);
  return (
    <Card>
      <CardHeader icon={<Sparkles size={13} />} title="Coach insights" />
      <CardBody>
        {list.length === 0 ? (
          <p className="py-4 text-center text-[13px] text-muted">
            Insights appear once you build a training history.
          </p>
        ) : (
          <ul className="space-y-3">
            {list.map((ins, i) => (
              <motion.li
                key={ins.kind}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
                className="flex gap-3 rounded-xl border border-line bg-surface2 p-3.5"
              >
                <span className="mt-0.5 flex-none">{toneIcon[ins.tone]}</span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold leading-tight">{ins.title}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{ins.body}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

/* ---------- Recent sessions ---------- */

export function RecentSessions() {
  const { sessions } = useApp();
  const recent = [...sessions].sort((a, b) => b.ts - a.ts).slice(0, 5);
  return (
    <Card>
      <CardHeader
        icon={<Flame size={13} />}
        title="Recent sessions"
        action={
          <Link
            href="/history"
            className="flex items-center gap-1 text-xs font-semibold text-brand transition-colors hover:text-brand2"
          >
            View all <ArrowRight size={12} />
          </Link>
        }
      />
      <CardBody>
        {recent.length === 0 ? (
          <p className="py-4 text-center text-[13px] text-muted">
            Sessions you log will show up here.
          </p>
        ) : (
          <ul className="space-y-2">
            {recent.map((s, i) => (
              <motion.li
                key={s.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className="flex items-center gap-3.5 rounded-xl border border-line bg-surface2 px-4 py-3 transition-colors hover:border-line-strong"
              >
                <div className="w-[64px] flex-none font-mono text-[11px] leading-tight text-brand2">
                  {fmtDate(s.ts)}
                  <span className="block text-[10px] text-muted2">{fmtTime(s.ts)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-bold">{guessSplit(s.muscles)}</p>
                  <p className="truncate text-[11.5px] text-muted">
                    {s.muscles.map((k) => MUSCLES[k].name).join(" · ")}
                  </p>
                </div>
                <Badge
                  tone={
                    s.intensity === "intense"
                      ? "danger"
                      : s.intensity === "moderate"
                      ? "warn"
                      : "ok"
                  }
                >
                  {s.intensity}
                </Badge>
              </motion.li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
