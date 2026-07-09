export type MuscleKey =
  | "chest"
  | "shoulders"
  | "triceps"
  | "back"
  | "traps"
  | "biceps"
  | "forearms"
  | "lowerback"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "abs";

export type SplitKey = "push" | "pull" | "legs" | "core";

export type Intensity = "light" | "moderate" | "intense";

export interface Session {
  id: string;
  ts: number;
  muscles: MuscleKey[];
  intensity: Intensity;
  note?: string;
}

export interface Settings {
  recoveryOverrides: Partial<Record<MuscleKey, number>>;
}

export interface Readiness {
  /** 0–100, 100 = fully recovered */
  pct: number;
  /** timestamp of last session hitting this muscle, or null */
  last: number | null;
  /** hours until fully recovered */
  remainH: number;
}

export type StatusKey = "fatigued" | "recovering" | "almost" | "ready";

export interface Insight {
  kind: "gap" | "blindspot" | "balance" | "volume" | "streak";
  tone: "good" | "warn" | "info";
  title: string;
  body: string;
}
