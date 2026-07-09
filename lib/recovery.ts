import {
  INTENSITY_MULT,
  MUSCLES,
  MUSCLE_KEYS,
  SPLITS,
  SPLIT_MUSCLES,
} from "./muscles";
import type {
  Insight,
  MuscleKey,
  Readiness,
  Session,
  Settings,
  SplitKey,
  StatusKey,
} from "./types";

export function recoveryHours(key: MuscleKey, settings?: Settings): number {
  return settings?.recoveryOverrides?.[key] ?? MUSCLES[key].hours;
}

export function readiness(
  key: MuscleKey,
  sessions: Session[],
  settings?: Settings,
  now: number = Date.now()
): Readiness {
  let best: Session | null = null;
  for (const s of sessions) {
    if (s.ts <= now && s.muscles.includes(key) && (!best || s.ts > best.ts)) {
      best = s;
    }
  }
  if (!best) return { pct: 100, last: null, remainH: 0 };
  const needed =
    recoveryHours(key, settings) * (INTENSITY_MULT[best.intensity] ?? 1);
  const elapsed = (now - best.ts) / 36e5;
  const pct = Math.max(0, Math.min(100, (elapsed / needed) * 100));
  return { pct, last: best.ts, remainH: Math.max(0, needed - elapsed) };
}

/* ---------- status & color ---------- */

const DARK_STOPS: [number, number, number, number][] = [
  [0, 255, 77, 94],
  [45, 255, 159, 67],
  [78, 255, 217, 61],
  [100, 52, 211, 153],
];
const LIGHT_STOPS: [number, number, number, number][] = [
  [0, 225, 29, 72],
  [45, 234, 88, 12],
  [78, 202, 138, 4],
  [100, 5, 150, 105],
];

export function colorFor(pct: number, dark: boolean): string {
  const stops = dark ? DARK_STOPS : LIGHT_STOPS;
  for (let i = 1; i < stops.length; i++) {
    if (pct <= stops[i][0]) {
      const [p0, r0, g0, b0] = stops[i - 1];
      const [p1, r1, g1, b1] = stops[i];
      const t = (pct - p0) / (p1 - p0);
      return `rgb(${Math.round(r0 + (r1 - r0) * t)},${Math.round(
        g0 + (g1 - g0) * t
      )},${Math.round(b0 + (b1 - b0) * t)})`;
    }
  }
  const last = stops[stops.length - 1];
  return `rgb(${last[1]},${last[2]},${last[3]})`;
}

export function statusOf(pct: number): StatusKey {
  if (pct >= 100) return "ready";
  if (pct >= 78) return "almost";
  if (pct >= 45) return "recovering";
  return "fatigued";
}

export const STATUS_LABEL: Record<StatusKey, string> = {
  ready: "Ready",
  almost: "Almost ready",
  recovering: "Recovering",
  fatigued: "Fatigued",
};

/* ---------- aggregate scores ---------- */

export function avgReadiness(
  sessions: Session[],
  settings?: Settings,
  now: number = Date.now()
): number {
  const sum = MUSCLE_KEYS.reduce(
    (a, k) => a + readiness(k, sessions, settings, now).pct,
    0
  );
  return sum / MUSCLE_KEYS.length;
}

export function splitScores(
  sessions: Session[],
  settings?: Settings,
  now: number = Date.now()
): Record<SplitKey, number> {
  const out = {} as Record<SplitKey, number>;
  (Object.keys(SPLIT_MUSCLES) as SplitKey[]).forEach((sk) => {
    const ms = SPLIT_MUSCLES[sk];
    out[sk] =
      ms.reduce((a, k) => a + readiness(k, sessions, settings, now).pct, 0) /
      ms.length;
  });
  return out;
}

export interface Suggestion {
  kind: "welcome" | "rest" | "train";
  split: SplitKey;
  avg: number;
  scores: Record<SplitKey, number>;
}

export function suggest(
  sessions: Session[],
  settings?: Settings,
  now: number = Date.now()
): Suggestion {
  const scores = splitScores(sessions, settings, now);
  if (!sessions.length)
    return { kind: "welcome", split: "push", avg: 100, scores };
  const order = (["push", "pull", "legs"] as SplitKey[]).sort(
    (a, b) => scores[b] - scores[a]
  );
  const best = order[0];
  if (scores[best] < 55)
    return { kind: "rest", split: best, avg: scores[best], scores };
  return { kind: "train", split: best, avg: scores[best], scores };
}

export function guessSplit(muscles: MuscleKey[]): string {
  const tally: Partial<Record<SplitKey, number>> = {};
  muscles.forEach((k) => {
    const s = MUSCLES[k].split;
    tally[s] = (tally[s] ?? 0) + 1;
  });
  const entries = Object.entries(tally) as [SplitKey, number][];
  if (entries.length > 2) return "Full Body";
  entries.sort((a, b) => b[1] - a[1]);
  return entries.length ? SPLITS[entries[0][0]].name : "Session";
}

/* ---------- insights ---------- */

export function insights(
  sessions: Session[],
  settings?: Settings,
  now: number = Date.now()
): Insight[] {
  if (!sessions.length) return [];
  const out: Insight[] = [];
  const day = 864e5;

  // 1. biggest gap on a previously-trained muscle
  let gapKey: MuscleKey | null = null;
  let gapDays = 0;
  for (const k of MUSCLE_KEYS) {
    const r = readiness(k, sessions, settings, now);
    if (r.last) {
      const d = Math.floor((now - r.last) / day);
      if (d > gapDays) {
        gapDays = d;
        gapKey = k;
      }
    }
  }
  if (gapKey && gapDays >= 5) {
    out.push({
      kind: "gap",
      tone: "warn",
      title: `${MUSCLES[gapKey].name} is being neglected`,
      body: `Last trained ${gapDays} days ago. It's fully recovered — work it into your next session.`,
    });
  }

  // 2. blind spots (never trained)
  const never = MUSCLE_KEYS.filter(
    (k) => !sessions.some((s) => s.muscles.includes(k))
  );
  if (sessions.length >= 4 && never.length) {
    out.push({
      kind: "blindspot",
      tone: "info",
      title: "Untouched muscle groups",
      body: `${never
        .slice(0, 3)
        .map((k) => MUSCLES[k].name)
        .join(", ")}${never.length > 3 ? ` +${never.length - 3} more` : ""} ${
        never.length === 1 ? "hasn't" : "haven't"
      } been logged yet.`,
    });
  }

  // 3. push/pull balance over last 14 days
  const recent = sessions.filter((s) => s.ts >= now - 14 * day);
  const count = (sk: SplitKey) =>
    recent.reduce(
      (a, s) => a + s.muscles.filter((m) => MUSCLES[m].split === sk).length,
      0
    );
  const push = count("push");
  const pull = count("pull");
  if (push + pull >= 6 && push > 0 && pull > 0) {
    const ratio = push / pull;
    if (ratio >= 1.6 || ratio <= 0.625) {
      const more = ratio > 1 ? "push" : "pull";
      const less = ratio > 1 ? "pull" : "push";
      out.push({
        kind: "balance",
        tone: "warn",
        title: `${more === "push" ? "Push" : "Pull"}-heavy fortnight`,
        body: `You've logged ${Math.max(push, pull)} ${more} vs ${Math.min(
          push,
          pull
        )} ${less} muscle hits in 14 days. Balance them to protect your shoulders.`,
      });
    }
  }

  // 4. weekly volume trend
  const thisWeek = sessions
    .filter((s) => s.ts >= now - 7 * day)
    .reduce((a, s) => a + s.muscles.length, 0);
  const lastWeek = sessions
    .filter((s) => s.ts >= now - 14 * day && s.ts < now - 7 * day)
    .reduce((a, s) => a + s.muscles.length, 0);
  if (lastWeek > 0) {
    const change = Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
    if (Math.abs(change) >= 25) {
      out.push({
        kind: "volume",
        tone: change > 0 ? "good" : "info",
        title:
          change > 0
            ? `Volume up ${change}% this week`
            : `Volume down ${Math.abs(change)}% this week`,
        body:
          change > 0
            ? "Nice momentum — keep recovery windows in mind as you ramp up."
            : "Lighter week so far. A deload is fine; just don't lose the habit.",
      });
    }
  }

  // 5. streak
  const streak = currentStreak(sessions, now);
  if (streak >= 3) {
    out.push({
      kind: "streak",
      tone: "good",
      title: `${streak}-day training streak`,
      body: "Consistency is the whole game. Protect the streak with at least a light session today.",
    });
  }

  const weight = { warn: 0, info: 1, good: 2 };
  return out.sort((a, b) => weight[a.tone] - weight[b.tone]).slice(0, 3);
}

/* ---------- streak ---------- */

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function currentStreak(
  sessions: Session[],
  now: number = Date.now()
): number {
  const days = new Set(sessions.map((s) => dayKey(s.ts)));
  let streak = 0;
  const d = new Date(now);
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d.getTime()))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
