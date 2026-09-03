"use client";

import { useMemo } from "react";
import {
  BarChart3,
  CalendarRange,
  Database,
  Dumbbell,
  PieChart,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { AreaTrend, Donut, HBars, Heatmap } from "@/components/charts/charts";
import { useApp } from "@/lib/state/store";
import { MUSCLES, MUSCLE_KEYS, SPLITS, SPLIT_KEYS } from "@/lib/domain/muscles";
import { dayKey } from "@/lib/domain/recovery";

const SPLIT_COLORS: Record<string, string> = {
  push: "var(--brand)",
  pull: "var(--brand-2)",
  legs: "#f59e0b",
  core: "#10b981",
};

export default function AnalyticsPage() {
  const { sessions, hydrated, now, openLog, loadDemo } = useApp();
  const day = 864e5;

  const volume = useMemo(() => {
    const cutoff = now - 30 * day;
    return MUSCLE_KEYS.map((k) => ({
      label: MUSCLES[k].name,
      value: sessions.filter((s) => s.ts >= cutoff && s.muscles.includes(k)).length,
      color: SPLIT_COLORS[MUSCLES[k].split],
    }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 9);
  }, [sessions, now, day]);

  const donut = useMemo(() => {
    const cutoff = now - 30 * day;
    return SPLIT_KEYS.map((sk) => ({
      label: SPLITS[sk].name,
      value: sessions
        .filter((s) => s.ts >= cutoff)
        .reduce(
          (a, s) => a + s.muscles.filter((m) => MUSCLES[m].split === sk).length,
          0
        ),
      color: SPLIT_COLORS[sk],
    }));
  }, [sessions, now, day]);

  const trend = useMemo(() => {
    const values: number[] = [];
    const labels: string[] = [];
    for (let w = 7; w >= 0; w--) {
      const start = now - (w + 1) * 7 * day;
      const end = now - w * 7 * day;
      values.push(sessions.filter((s) => s.ts >= start && s.ts < end).length);
      labels.push(w === 0 ? "now" : `-${w}w`);
    }
    return { values, labels };
  }, [sessions, now, day]);

  const heatmap = useMemo(() => {
    const weeks: number[][] = [];
    const monthLabels: (string | null)[] = [];
    const today = new Date(now);
    const dow = today.getDay();
    let lastMonth = -1;
    for (let w = 15; w >= 0; w--) {
      const col: number[] = [];
      let label: string | null = null;
      for (let d = 0; d < 7; d++) {
        const date = new Date(now - (dow - d) * day - w * 7 * day);
        if (date.getTime() > now + day) {
          col.push(0);
          continue;
        }
        const key = dayKey(date.getTime());
        col.push(
          sessions
            .filter((s) => dayKey(s.ts) === key)
            .reduce((a, s) => a + s.muscles.length, 0)
        );
        if (d === 0 && date.getMonth() !== lastMonth) {
          lastMonth = date.getMonth();
          label = date.toLocaleDateString(undefined, { month: "short" });
        }
      }
      weeks.push(col);
      monthLabels.push(label);
    }
    return { weeks, monthLabels };
  }, [sessions, now, day]);

  if (!hydrated) {
    return (
      <div className="grid gap-5 lg:grid-cols-2" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[260px] rounded-xl2" />
        ))}
      </div>
    );
  }

  if (sessions.length < 2) {
    return (
      <Card>
        <EmptyState
          icon={<BarChart3 size={22} />}
          title="Not enough data yet"
          body="Analytics unlock after a couple of logged sessions. Train, log, and watch the trends build."
          action={
            <>
              <Button variant="primary" size="sm" onClick={() => openLog()}>
                <Zap size={14} /> Log a session
              </Button>
              <Button size="sm" onClick={loadDemo}>
                <Database size={14} /> Load demo data
              </Button>
            </>
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader icon={<Dumbbell size={13} />} title="Volume by muscle · 30 days" />
        <CardBody>
          <HBars data={volume} />
        </CardBody>
      </Card>

      <Card className="min-w-0">
        <CardHeader icon={<PieChart size={13} />} title="Split distribution · 30 days" />
        <CardBody>
          <Donut
            slices={donut}
            centerValue={`${donut.reduce((a, s) => a + s.value, 0)}`}
            centerLabel="muscle hits"
          />
        </CardBody>
      </Card>

      <Card className="min-w-0">
        <CardHeader icon={<TrendingUp size={13} />} title="Sessions per week · 8 weeks" />
        <CardBody>
          <AreaTrend values={trend.values} labels={trend.labels} />
        </CardBody>
      </Card>

      <Card className="min-w-0">
        <CardHeader icon={<CalendarRange size={13} />} title="Training heatmap · 16 weeks" />
        <CardBody>
          <Heatmap weeks={heatmap.weeks} monthLabels={heatmap.monthLabels} />
        </CardBody>
      </Card>
    </div>
  );
}
