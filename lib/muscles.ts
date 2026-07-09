import type { Intensity, MuscleKey, SplitKey } from "./types";

export const MUSCLES: Record<
  MuscleKey,
  { name: string; hours: number; split: SplitKey }
> = {
  chest: { name: "Chest", hours: 48, split: "push" },
  shoulders: { name: "Shoulders", hours: 48, split: "push" },
  triceps: { name: "Triceps", hours: 36, split: "push" },
  back: { name: "Lats", hours: 48, split: "pull" },
  traps: { name: "Traps", hours: 48, split: "pull" },
  biceps: { name: "Biceps", hours: 36, split: "pull" },
  forearms: { name: "Forearms", hours: 24, split: "pull" },
  lowerback: { name: "Lower Back", hours: 72, split: "pull" },
  quads: { name: "Quads", hours: 72, split: "legs" },
  hamstrings: { name: "Hamstrings", hours: 60, split: "legs" },
  glutes: { name: "Glutes", hours: 60, split: "legs" },
  calves: { name: "Calves", hours: 36, split: "legs" },
  abs: { name: "Abs / Core", hours: 24, split: "core" },
};

export const MUSCLE_KEYS = Object.keys(MUSCLES) as MuscleKey[];

export const SPLITS: Record<
  SplitKey,
  { name: string; blurb: string }
> = {
  push: {
    name: "Push Day",
    blurb: "Chest, shoulders & triceps are primed. Press something heavy.",
  },
  pull: {
    name: "Pull Day",
    blurb: "Back, traps, biceps & grip are ready to row and pull.",
  },
  legs: {
    name: "Leg Day",
    blurb: "Lower body is recharged. Squat, hinge, lunge.",
  },
  core: { name: "Core Day", blurb: "Core is fresh — carve it up." },
};

export const SPLIT_KEYS = Object.keys(SPLITS) as SplitKey[];

export const SPLIT_MUSCLES: Record<SplitKey, MuscleKey[]> = {
  push: MUSCLE_KEYS.filter((k) => MUSCLES[k].split === "push"),
  pull: MUSCLE_KEYS.filter((k) => MUSCLES[k].split === "pull"),
  legs: MUSCLE_KEYS.filter((k) => MUSCLES[k].split === "legs"),
  core: MUSCLE_KEYS.filter((k) => MUSCLES[k].split === "core"),
};

export const INTENSITY_MULT: Record<Intensity, number> = {
  light: 0.75,
  moderate: 1,
  intense: 1.25,
};

export const INTENSITIES = ["light", "moderate", "intense"] as const;

/* ============ SVG geometry (viewBox 0 0 220 470, mirrored across x=110) ============ */

export const MIRROR = "translate(220,0) scale(-1,1)";

export interface PathDef {
  d: string;
  mirror?: boolean;
}

export const SILHOUETTE: {
  circles: { cx: number; cy: number; r: number; mirror?: boolean }[];
  paths: PathDef[];
  foot: PathDef;
} = {
  circles: [
    { cx: 110, cy: 32, r: 20 },
    { cx: 174, cy: 224, r: 9, mirror: true },
  ],
  paths: [
    { d: "M100,46 L100,68 L120,68 L120,46 Q110,54 100,46 Z" },
    {
      d: "M74,70 Q110,60 146,70 L141,150 Q141,166 137,180 L142,215 Q110,232 78,215 L83,180 Q79,166 79,150 Z",
    },
    {
      d: "M144,72 Q162,78 165,100 L173,150 L179,198 Q180,212 172,214 Q164,215 162,200 L153,152 L142,116 Z",
      mirror: true,
    },
    {
      d: "M112,214 L141,214 Q143,270 137,320 L134,368 Q133,398 130,422 L128,442 Q127,451 120,451 L116,451 Q112,449 112,440 Z",
      mirror: true,
    },
  ],
  foot: {
    d: "M112,443 L129,443 Q137,452 129,457 L115,457 Q110,452 112,443 Z",
    mirror: true,
  },
};

export const ABS_DECO =
  "M110,134 L110,209 M97,150 Q110,146 123,150 M97,166 Q110,162 123,166 M98,182 Q110,178 122,182";

export const MUSCLE_PATHS: Record<
  "front" | "back",
  Partial<Record<MuscleKey, PathDef[]>>
> = {
  front: {
    shoulders: [
      {
        d: "M145,71 Q160,75 163,92 Q164,105 156,107 Q146,105 143,92 Q141,79 145,71 Z",
        mirror: true,
      },
    ],
    chest: [
      {
        d: "M112,84 Q128,81 140,90 Q146,98 144,110 Q140,125 124,129 Q114,129 112,120 Z",
        mirror: true,
      },
    ],
    biceps: [
      {
        d: "M148,112 Q158,114 161,128 L166,152 Q166,161 160,161 Q153,160 151,148 L146,124 Q145,114 148,112 Z",
        mirror: true,
      },
    ],
    forearms: [
      {
        d: "M158,165 Q166,165 168,173 L174,197 Q175,206 170,207 Q164,207 162,199 L156,177 Q154,167 158,165 Z",
        mirror: true,
      },
    ],
    abs: [
      { d: "M96,134 Q110,129 124,134 L122,196 Q118,211 110,215 Q102,211 98,196 Z" },
    ],
    quads: [
      {
        d: "M114,220 Q136,218 138,242 Q140,276 134,310 Q131,323 122,323 Q114,321 113,306 L112,242 Q112,222 114,220 Z",
        mirror: true,
      },
    ],
  },
  back: {
    traps: [
      {
        d: "M86,72 L110,52 L134,72 Q123,83 116,110 L110,121 L104,110 Q97,83 86,72 Z",
      },
    ],
    shoulders: [
      {
        d: "M145,71 Q160,75 163,92 Q164,105 156,107 Q146,105 143,92 Q141,79 145,71 Z",
        mirror: true,
      },
    ],
    back: [
      {
        d: "M117,96 Q133,97 142,105 L140,131 Q132,161 117,173 Q113,165 113,141 L113,104 Q113,96 117,96 Z",
        mirror: true,
      },
    ],
    lowerback: [
      { d: "M100,168 Q110,163 120,168 L118,205 Q110,211 102,205 Z" },
    ],
    triceps: [
      {
        d: "M148,111 Q159,113 162,127 L167,152 Q167,162 161,162 Q154,161 152,149 L147,123 Q146,113 148,111 Z",
        mirror: true,
      },
    ],
    forearms: [
      {
        d: "M158,165 Q166,165 168,173 L174,197 Q175,206 170,207 Q164,207 162,199 L156,177 Q154,167 158,165 Z",
        mirror: true,
      },
    ],
    glutes: [
      {
        d: "M112,212 Q135,210 140,225 Q144,245 132,255 Q116,259 112,246 Z",
        mirror: true,
      },
    ],
    hamstrings: [
      {
        d: "M114,259 Q134,259 136,278 Q137,301 132,321 Q128,331 120,331 Q114,329 113,315 L112,277 Q112,261 114,259 Z",
        mirror: true,
      },
    ],
    calves: [
      {
        d: "M114,337 Q132,335 133,354 Q134,376 128,390 Q123,396 118,392 Q113,384 112,368 L112,349 Q112,339 114,337 Z",
        mirror: true,
      },
    ],
  },
};
