"use client";

import { Activity, CalendarDays, CheckCircle2, Flame } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/badge";
import { Bars } from "@/components/charts/charts";
import {
  FocusCard,
  InsightsCard,
  KpiCard,
  RecentSessions,
} from "@/components/dashboard/widgets";
import { ForecastCard, PlannerCard } from "@/components/dashboard/planner";
import { useApp } from "@/lib/state/store";
import { MUSCLE_KEYS } from "@/lib/domain/muscles";
import { avgReadiness, currentStreak, dayKey, readiness } from "@/lib/domain/recovery";

export default function DashboardPage() {
  const { sessions, settings, hydrated, now } = useApp();

  if (!hydrated) return <DashboardSkeleton />;

  const day = 864e5;
  const readinessNow = Math.round(avgReadiness(sessions, settings, now));
  const readinessYesterday = Math.round(
    avgReadiness(sessions, settings, now - day)
  );
  const streak = currentStreak(sessions, now);
  const weekCount = sessions.filter((s) => s.ts >= now - 7 * day).length;
  const prevWeekCount = sessions.filter(
    (s) => s.ts >= now - 14 * day && s.ts < now - 7 * day
  ).length;
  const readyCount = MUSCLE_KEYS.filter(
    (k) => readiness(k, sessions, settings, now).pct >= 100
  ).length;

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const key = dayKey(d.getTime());
    return {
      label: ["S", "M", "T", "W", "T", "F", "S"][d.getDay()],
      value: sessions
        .filter((s) => dayKey(s.ts) === key)
        .reduce((a, s) => a + s.muscles.length, 0),
      highlight: i === 6,
    };
  });

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard
          icon={<Activity size={17} />}
          label="Body readiness"
          value={readinessNow}
          suffix="%"
          trend={readinessNow - readinessYesterday}
          trendLabel="vs yesterday"
          delay={0}
        />
        <KpiCard
          icon={
            <Flame
              size={17}
              className={streak > 0 ? "flame text-warn" : undefined}
            />
          }
          label="Day streak"
          value={streak}
          trendLabel={streak > 0 ? "keep it alive" : "start today"}
          delay={0.06}
        />
        <KpiCard
          icon={<CalendarDays size={17} />}
          label="Sessions this week"
          value={weekCount}
          trend={weekCount - prevWeekCount}
          trendLabel="vs last week"
          delay={0.12}
        />
        <KpiCard
          icon={<CheckCircle2 size={17} />}
          label="Muscles ready"
          value={readyCount}
          suffix={` / ${MUSCLE_KEYS.length}`}
          delay={0.18}
        />
      </div>

      {/*
        min-w-0 on both columns: a grid item defaults to `min-width: auto`, so it
        refuses to shrink below its content's min-content width. On a phone that
        let one wide card stretch the single-column track to 470px and gave the
        whole page a horizontal scrollbar.
      */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <FocusCard />
          <PlannerCard />
          <Card>
            <CardHeader icon={<CalendarDays size={13} />} title="Weekly activity" />
            <CardBody>
              <Bars data={week} />
            </CardBody>
          </Card>
        </div>
        <div className="min-w-0 space-y-5">
          <ForecastCard />
          <InsightsCard />
          <RecentSessions />
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[120px] rounded-xl2" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Skeleton className="h-[260px] rounded-xl2" />
          <Skeleton className="h-[180px] rounded-xl2" />
        </div>
        <div className="space-y-5">
          <Skeleton className="h-[200px] rounded-xl2" />
          <Skeleton className="h-[240px] rounded-xl2" />
        </div>
      </div>
    </div>
  );
}
