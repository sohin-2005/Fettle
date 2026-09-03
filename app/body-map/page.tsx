"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { HeartPulse, PersonStanding, Timer, Zap } from "lucide-react";
import { BodyMap, MapLegend } from "@/components/body/body-map";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { useTheme } from "@/lib/state/theme";
import { useApp } from "@/lib/state/store";
import { MUSCLES, MUSCLE_KEYS, SPLITS } from "@/lib/domain/muscles";
import {
  colorFor,
  readiness,
  recoveryHours,
  statusOf,
  STATUS_LABEL,
} from "@/lib/domain/recovery";
import type { MuscleKey } from "@/lib/domain/types";
import { agoStr, cn, fmtDateFull } from "@/lib/utils";

export default function BodyMapPage() {
  const { sessions, settings, hydrated, now, openLog, health } = useApp();
  const { resolved } = useTheme();
  const dark = resolved === "dark";
  const [focusKey, setFocusKey] = useState<MuscleKey | null>(null);
  const [mobileView, setMobileView] = useState<"front" | "back">("front");

  if (!hydrated) {
    return (
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]" aria-busy="true">
        <Skeleton className="h-[560px] rounded-xl2" />
        <Skeleton className="h-[560px] rounded-xl2" />
      </div>
    );
  }

  const sorted = [...MUSCLE_KEYS].sort(
    (a, b) =>
      readiness(a, sessions, settings, now).pct -
      readiness(b, sessions, settings, now).pct
  );

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_380px]">
      {/* map card */}
      <Card>
        <CardHeader
          icon={<PersonStanding size={13} />}
          title="Recovery body map"
          action={
            <Segmented
              label="Body view"
              value={mobileView}
              onChange={setMobileView}
              options={[
                { value: "front", label: "Front" },
                { value: "back", label: "Back" },
              ]}
              className="sm:hidden"
            />
          }
        />
        <CardBody>
          <p className="mb-4 text-center text-[12.5px] text-muted">
            Hover a muscle for details · click to inspect
          </p>
          <div className="hidden gap-4 sm:grid sm:grid-cols-2">
            <BodyMap
              view="front"
              sessions={sessions}
              settings={settings}
              now={now}
              dark={dark}
              health={health}
              selected={focusKey ? [focusKey] : []}
              onSelect={setFocusKey}
            />
            <BodyMap
              view="back"
              sessions={sessions}
              settings={settings}
              now={now}
              dark={dark}
              health={health}
              selected={focusKey ? [focusKey] : []}
              onSelect={setFocusKey}
            />
          </div>
          <div className="sm:hidden">
            <BodyMap
              view={mobileView}
              sessions={sessions}
              settings={settings}
              now={now}
              dark={dark}
              health={health}
              selected={focusKey ? [focusKey] : []}
              onSelect={setFocusKey}
            />
          </div>
          {health.completed && health.injuries.length > 0 && (
            <p className="mt-3 text-center text-[11.5px] text-muted2">
              <span className="text-warn">⚠ Dashed outline</span> = area with a
              recorded injury — see the Health tab for watch-outs.
            </p>
          )}
          <MapLegend />
        </CardBody>
      </Card>

      {/* detail column */}
      <div className="space-y-5">
        <Card>
          <CardHeader icon={<HeartPulse size={13} />} title="Muscle detail" />
          <CardBody>
            {!focusKey ? (
              <EmptyState
                icon={<PersonStanding size={22} />}
                title="Select a muscle"
                body="Click any muscle group on the body map to inspect its recovery status and training history."
              />
            ) : (
              <MuscleDetail
                key={focusKey}
                muscle={focusKey}
                dark={dark}
                onLog={() => openLog([focusKey])}
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={<Timer size={13} />} title="All muscle groups" />
          <CardBody className="max-h-[380px] space-y-1.5 overflow-y-auto">
            {sorted.map((k) => {
              const r = readiness(k, sessions, settings, now);
              const col = colorFor(r.pct, dark);
              return (
                <button
                  key={k}
                  onClick={() => setFocusKey(k)}
                  aria-pressed={focusKey === k}
                  className={cn(
                    "grid w-full grid-cols-[100px_1fr_40px] items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all",
                    focusKey === k
                      ? "border-brand/50 bg-brand/5"
                      : "border-transparent hover:border-line hover:bg-surface2"
                  )}
                >
                  <span className="truncate text-[13px] font-semibold">
                    {MUSCLES[k].name}
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-surface2">
                    <motion.span
                      className="block h-full rounded-full"
                      style={{ background: col }}
                      initial={{ width: 0 }}
                      animate={{ width: `${r.pct}%` }}
                      transition={{ duration: 0.6, ease: [0.3, 0.7, 0.3, 1] }}
                    />
                  </span>
                  <span className="text-right font-mono text-[11px] text-muted">
                    {Math.round(r.pct)}%
                  </span>
                </button>
              );
            })}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function MuscleDetail({
  muscle,
  dark,
  onLog,
}: {
  muscle: MuscleKey;
  dark: boolean;
  onLog: () => void;
}) {
  const { sessions, settings, now } = useApp();
  const r = readiness(muscle, sessions, settings, now);
  const col = colorFor(r.pct, dark);
  const status = statusOf(r.pct);
  const history = sessions
    .filter((s) => s.muscles.includes(muscle))
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-extrabold tracking-tight">
            {MUSCLES[muscle].name}
          </h3>
          <Badge tone="brand" className="mt-1.5">
            {SPLITS[MUSCLES[muscle].split].name}
          </Badge>
        </div>
        <span
          className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
          style={{ background: `${col}22`, color: col }}
        >
          {STATUS_LABEL[status]}
        </span>
      </div>

      <div className="mt-5 flex items-end justify-between">
        <p className="font-mono text-4xl font-semibold" style={{ color: col }}>
          {Math.round(r.pct)}%
        </p>
        <p className="text-right text-[12px] leading-snug text-muted">
          {r.pct >= 100 ? (
            "Fully recovered"
          ) : (
            <>
              Ready in <b className="text-ink">~{Math.ceil(r.remainH)}h</b>
            </>
          )}
        </p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface2">
        <motion.div
          className="h-full rounded-full"
          style={{ background: col, boxShadow: `0 0 10px ${col}66` }}
          initial={{ width: 0 }}
          animate={{ width: `${r.pct}%` }}
          transition={{ duration: 0.7, ease: [0.3, 0.7, 0.3, 1] }}
        />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-[12.5px]">
        <div className="rounded-xl border border-line bg-surface2 p-3">
          <dt className="text-muted">Last trained</dt>
          <dd className="mt-0.5 font-bold">{agoStr(r.last, now)}</dd>
        </div>
        <div className="rounded-xl border border-line bg-surface2 p-3">
          <dt className="text-muted">Recovery window</dt>
          <dd className="mt-0.5 font-bold">
            {recoveryHours(muscle, settings)}h base
          </dd>
        </div>
      </dl>

      {history.length > 0 && (
        <div className="mt-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Recent sessions
          </p>
          <ul className="mt-2 space-y-1.5">
            {history.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[12.5px]"
              >
                <span className="text-muted">{fmtDateFull(s.ts)}</span>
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
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button variant="primary" className="mt-5 w-full" onClick={onLog}>
        <Zap size={15} /> Log {MUSCLES[muscle].name} session
      </Button>
    </motion.div>
  );
}
