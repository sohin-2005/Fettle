import type { MuscleKey, Session, Settings, SplitKey } from "./types";
import { MUSCLES, SPLITS, SPLIT_MUSCLES } from "./muscles";
import { dayKey, readiness, suggest } from "./recovery";

/* ============================================================
   Health profile
   ============================================================ */

export interface HealthProfile {
  completed: boolean;
  name?: string;
  age?: number;
  sex?: "male" | "female" | "other";
  heightCm?: number;
  weightKg?: number;
  experience?: "beginner" | "intermediate" | "advanced";
  goal?: "muscle" | "fatloss" | "fitness";
  conditions: string[];
  conditionsNote?: string;
  injuries: string[];
  injuriesNote?: string;
  updatedAt: number;
}

export const EMPTY_HEALTH: HealthProfile = {
  completed: false,
  conditions: [],
  injuries: [],
  updatedAt: 0,
};

export const GOALS = [
  { id: "muscle", label: "Build muscle" },
  { id: "fatloss", label: "Lose fat" },
  { id: "fitness", label: "Stay fit" },
] as const;

export const EXPERIENCE = [
  { id: "beginner", label: "New to lifting" },
  { id: "intermediate", label: "1–3 years" },
  { id: "advanced", label: "3+ years" },
] as const;

/* ---------- medical conditions ---------- */

export interface ConditionDef {
  id: string;
  name: string;
  trainingAdvice: string;
  nutritionAdvice?: string;
  avoidSupplements?: string[]; // supplement ids
}

export const CONDITIONS: ConditionDef[] = [
  {
    id: "hypertension",
    name: "High blood pressure",
    trainingAdvice:
      "Avoid breath-holding (Valsalva) on heavy lifts — exhale on effort, keep rest periods honest, and skip max-effort singles.",
    nutritionAdvice: "Watch sodium and limit stimulants.",
    avoidSupplements: ["preworkout", "caffeine"],
  },
  {
    id: "diabetes",
    name: "Diabetes",
    trainingAdvice:
      "Keep fast-acting carbs nearby, check glucose around intense sessions, and prefer consistent daily training times.",
    nutritionAdvice: "Prefer low-GI carbs (oats, sweet potato) around workouts.",
  },
  {
    id: "heart",
    name: "Heart condition",
    trainingAdvice:
      "Get physician clearance for high-intensity work. Build up gradually and monitor how you feel between sets.",
    avoidSupplements: ["preworkout", "caffeine"],
  },
  {
    id: "asthma",
    name: "Asthma",
    trainingAdvice:
      "Warm up longer than you think you need, keep your inhaler in your gym bag, and be careful with high-rep leg work in cold air.",
  },
  {
    id: "kidney",
    name: "Kidney / liver issues",
    trainingAdvice: "Hydrate well and avoid extreme protein loading.",
    nutritionAdvice:
      "Discuss protein and creatine intake with your doctor before supplementing.",
    avoidSupplements: ["creatine", "whey"],
  },
  {
    id: "joints",
    name: "Arthritis / joint pain",
    trainingAdvice:
      "Favor controlled tempo and moderate loads over max weights. Warm the joint thoroughly and stop on sharp pain.",
    avoidSupplements: [],
  },
  {
    id: "lactose",
    name: "Lactose intolerance",
    trainingAdvice: "",
    nutritionAdvice:
      "Swap whey concentrate for isolate or plant protein; skip dairy-based recovery foods.",
    avoidSupplements: ["whey"],
  },
];

/* ---------- injuries ---------- */

export interface InjuryDef {
  id: string;
  name: string;
  muscles: MuscleKey[];
  advice: string;
}

export const INJURY_AREAS: InjuryDef[] = [
  {
    id: "shoulder",
    name: "Shoulder",
    muscles: ["shoulders", "chest", "triceps"],
    advice:
      "Warm up rotator cuffs before any pressing. Keep dumbbell presses in a comfortable range and avoid behind-the-neck movements.",
  },
  {
    id: "knee",
    name: "Knee",
    muscles: ["quads", "hamstrings", "glutes", "calves"],
    advice:
      "Control squat depth, avoid bouncing out of the hole, and build up leg volume slowly. Box squats and leg press can be kinder.",
  },
  {
    id: "lowback",
    name: "Lower back",
    muscles: ["lowerback", "hamstrings", "glutes"],
    advice:
      "Brace hard on hinges, cap deadlift loads, and consider trap-bar or Romanian variations. Never train through back pain.",
  },
  {
    id: "elbow",
    name: "Elbow",
    muscles: ["biceps", "triceps", "forearms"],
    advice:
      "Ease off skull-crushers and heavy curls; cable variations and higher reps are usually more comfortable.",
  },
  {
    id: "wrist",
    name: "Wrist",
    muscles: ["forearms", "biceps"],
    advice: "Use wrist wraps on pressing days and neutral-grip variations.",
  },
  {
    id: "hip",
    name: "Hip",
    muscles: ["glutes", "quads", "hamstrings"],
    advice:
      "Mobilize hips before lower-body work; limit deep range under heavy load until pain-free.",
  },
  {
    id: "ankle",
    name: "Ankle",
    muscles: ["calves"],
    advice: "Elevate heels on squats if mobility is limited; build calves with controlled tempo.",
  },
  {
    id: "neck",
    name: "Neck",
    muscles: ["traps", "shoulders"],
    advice: "Avoid loaded shrugs at max weight and keep a neutral neck on all lifts.",
  },
];

/* ---------- caution engine ---------- */

export interface Caution {
  source: string; // "Knee injury" / "High blood pressure"
  text: string;
  severity: "warn" | "info";
}

/** Cautions relevant to a specific split (or all, if no split given). */
export function cautionsFor(
  profile: HealthProfile,
  split?: SplitKey
): Caution[] {
  const out: Caution[] = [];
  const splitMuscles = split ? SPLIT_MUSCLES[split] : null;

  for (const id of profile.injuries) {
    const inj = INJURY_AREAS.find((i) => i.id === id);
    if (!inj) continue;
    const relevant =
      !splitMuscles || inj.muscles.some((m) => splitMuscles.includes(m));
    if (relevant) {
      out.push({
        source: `${inj.name} injury`,
        text: inj.advice,
        severity: "warn",
      });
    }
  }
  for (const id of profile.conditions) {
    const c = CONDITIONS.find((x) => x.id === id);
    if (!c || !c.trainingAdvice) continue;
    out.push({ source: c.name, text: c.trainingAdvice, severity: "info" });
  }
  return out;
}

export function bmi(profile: HealthProfile): number | null {
  if (!profile.heightCm || !profile.weightKg) return null;
  const m = profile.heightCm / 100;
  return profile.weightKg / (m * m);
}

/** Daily protein target (g) — 1.6–2.2 g/kg for lifters (ISSN guidance). */
export function proteinTarget(profile: HealthProfile): [number, number] | null {
  if (!profile.weightKg) return null;
  return [Math.round(profile.weightKg * 1.6), Math.round(profile.weightKg * 2.2)];
}

/* ============================================================
   Nutrition dataset — recovery foods & supplements
   Sources: ISSN position stands, PMC sports-nutrition reviews,
   Cleveland Clinic / Mount Sinai creatine guidance.
   Mirrored in supabase/migration-02-health.sql (nutrition_items).
   ============================================================ */

export interface FoodItem {
  id: string;
  name: string;
  kind: "food";
  category: "protein" | "carb" | "recovery" | "micro";
  benefit: string;
  timing: string;
  goals: string[]; // which goals it's most relevant for
  avoidConditions?: string[]; // condition ids
}

export interface SupplementItem {
  id: string;
  name: string;
  kind: "supplement";
  dose: string;
  timing: string;
  benefit: string;
  caution?: string;
}

export const FOODS: FoodItem[] = [
  { id: "eggs", name: "Whole eggs", kind: "food", category: "protein", benefit: "Complete protein plus leucine to trigger muscle protein synthesis.", timing: "Breakfast or post-workout", goals: ["muscle", "fitness", "fatloss"] },
  { id: "chicken", name: "Chicken breast", kind: "food", category: "protein", benefit: "~31g lean protein per 100g — the cheapest path to your daily target.", timing: "Lunch / dinner", goals: ["muscle", "fatloss", "fitness"] },
  { id: "salmon", name: "Salmon", kind: "food", category: "protein", benefit: "Protein plus omega-3s that blunt exercise-induced inflammation.", timing: "2–3 dinners a week", goals: ["muscle", "fitness"] },
  { id: "greekyogurt", name: "Greek yogurt", kind: "food", category: "protein", benefit: "Slow-digesting casein — feeds muscles overnight.", timing: "Before bed", goals: ["muscle", "fatloss", "fitness"], avoidConditions: ["lactose"] },
  { id: "cottage", name: "Cottage cheese", kind: "food", category: "protein", benefit: "Casein-rich; pairs with fruit for a recovery snack.", timing: "Evening snack", goals: ["muscle"], avoidConditions: ["lactose"] },
  { id: "oats", name: "Oats", kind: "food", category: "carb", benefit: "Low-GI carbs that refill glycogen without a sugar spike.", timing: "Breakfast / pre-workout", goals: ["muscle", "fatloss", "fitness"] },
  { id: "rice", name: "White rice", kind: "food", category: "carb", benefit: "Fast, easy glycogen after hard sessions — gentle on the gut.", timing: "Post-workout meal", goals: ["muscle", "fitness"] },
  { id: "sweetpotato", name: "Sweet potato", kind: "food", category: "carb", benefit: "Steady carbs plus potassium for muscle function.", timing: "Dinner on training days", goals: ["muscle", "fatloss", "fitness"] },
  { id: "banana", name: "Banana", kind: "food", category: "carb", benefit: "Quick carbs + potassium; the original pre-workout.", timing: "30–60 min before training", goals: ["muscle", "fitness", "fatloss"] },
  { id: "tartcherry", name: "Tart cherry juice", kind: "food", category: "recovery", benefit: "Shown to reduce soreness and speed strength recovery after hard sessions.", timing: "Evening after intense days", goals: ["muscle", "fitness"], avoidConditions: ["diabetes"] },
  { id: "watermelon", name: "Watermelon", kind: "food", category: "recovery", benefit: "Citrulline and fluids — helps soreness and rehydration.", timing: "Post-workout", goals: ["fitness", "muscle"] },
  { id: "blueberries", name: "Blueberries", kind: "food", category: "micro", benefit: "Polyphenols that fight exercise-induced oxidative stress.", timing: "Any time — great in yogurt", goals: ["muscle", "fatloss", "fitness"] },
  { id: "spinach", name: "Spinach & leafy greens", kind: "food", category: "micro", benefit: "Magnesium and nitrates — muscle function and blood flow.", timing: "Daily", goals: ["muscle", "fatloss", "fitness"] },
  { id: "almonds", name: "Almonds & walnuts", kind: "food", category: "micro", benefit: "Vitamin E, magnesium and omega-3s (walnuts) for recovery.", timing: "Snack", goals: ["muscle", "fitness"] },
];

export const SUPPLEMENTS: SupplementItem[] = [
  { id: "whey", name: "Whey protein", kind: "supplement", dose: "20–40 g", timing: "Post-workout or to hit daily protein", benefit: "Fastest way to reach 1.6–2.2 g protein per kg bodyweight daily.", caution: "Use isolate or plant protein if lactose intolerant." },
  { id: "creatine", name: "Creatine monohydrate", kind: "supplement", dose: "3–5 g daily", timing: "Any time, every day (consistency > timing)", benefit: "The most-studied supplement in sport: more strength, more lean mass.", caution: "Check with your doctor if you have kidney issues. Drink plenty of water." },
  { id: "omega3", name: "Omega-3 (fish oil)", kind: "supplement", dose: "1–3 g EPA+DHA", timing: "With meals", benefit: "Reduces inflammation and supports joint + heart health." },
  { id: "vitd", name: "Vitamin D3", kind: "supplement", dose: "1000–2000 IU", timing: "Morning, with fat", benefit: "Supports muscle function, bone health and testosterone; most lifters are low." },
  { id: "magnesium", name: "Magnesium glycinate", kind: "supplement", dose: "200–400 mg", timing: "Before bed", benefit: "Better sleep quality — and sleep is where recovery actually happens." },
  { id: "caffeine", name: "Caffeine", kind: "supplement", dose: "3–6 mg/kg", timing: "30–45 min pre-workout", benefit: "Proven strength and endurance boost.", caution: "Skip if you have high blood pressure or a heart condition; avoid within 8h of bed." },
  { id: "preworkout", name: "Pre-workout blends", kind: "supplement", dose: "Per label — start half", timing: "20–30 min before training", benefit: "Convenient caffeine + citrulline combo for hard sessions.", caution: "Not recommended with blood-pressure or heart conditions." },
  { id: "electrolytes", name: "Electrolytes", kind: "supplement", dose: "Per label", timing: "During long / sweaty sessions", benefit: "Sodium, potassium and magnesium lost in sweat — cramps' worst enemy." },
];

/** Personalized lists: filters out items conflicting with conditions and tags the rest. */
export function recommendationsFor(profile: HealthProfile): {
  foods: FoodItem[];
  supplements: (SupplementItem & { blocked?: string })[];
} {
  const goal = profile.goal ?? "fitness";
  const conditions = new Set(profile.conditions);
  const avoid = new Set<string>();
  for (const id of profile.conditions) {
    CONDITIONS.find((c) => c.id === id)?.avoidSupplements?.forEach((s) =>
      avoid.add(s)
    );
  }
  const foods = FOODS.filter(
    (f) =>
      f.goals.includes(goal) &&
      !(f.avoidConditions ?? []).some((c) => conditions.has(c))
  );
  const supplements = SUPPLEMENTS.map((s) =>
    avoid.has(s.id)
      ? {
          ...s,
          blocked:
            "Flagged for one of your medical conditions — ask your doctor first.",
        }
      : s
  );
  return { foods, supplements };
}

/* ============================================================
   Daily notifications
   ============================================================ */

export interface Notif {
  id: string;
  kind: "ready" | "plan" | "nutrition" | "supplement" | "caution";
  title: string;
  body: string;
}

export function generateNotifications(args: {
  sessions: Session[];
  settings: Settings;
  health: HealthProfile;
  now: number;
}): Notif[] {
  const { sessions, settings, health, now } = args;
  const out: Notif[] = [];
  const today = dayKey(now);
  const doy = Math.floor(now / 864e5);

  // 1. today's plan
  if (sessions.length) {
    const s = suggest(sessions, settings, now);
    out.push({
      id: `plan-${today}`,
      kind: "plan",
      title:
        s.kind === "rest"
          ? "Today's call: rest & recover"
          : // SPLITS[...] gives "Push Day", not the raw "push" key
            `Today's call: ${SPLITS[s.split].name} (${Math.round(s.avg)}% ready)`,
      body:
        s.kind === "rest"
          ? "Nothing is recovered enough to push hard. Sleep, eat protein, walk."
          : "Your readiest muscle group is waiting. Log it when you're done.",
    });
  }

  // 2. muscles that came back online in the last 12h
  const justReady = (Object.keys(MUSCLES) as MuscleKey[]).filter((k) => {
    const nowR = readiness(k, sessions, settings, now);
    const beforeR = readiness(k, sessions, settings, now - 12 * 36e5);
    return nowR.pct >= 100 && beforeR.pct < 100 && nowR.last !== null;
  });
  if (justReady.length) {
    out.push({
      id: `ready-${today}-${justReady.join("-")}`,
      kind: "ready",
      title: `${justReady.map((k) => MUSCLES[k].name).join(" & ")} back to 100%`,
      body: "Fully recovered and ready to be trained again.",
    });
  }

  // 3. nutrition tip of the day (personalized)
  const { foods, supplements } = recommendationsFor(health);
  if (foods.length) {
    const f = foods[doy % foods.length];
    out.push({
      id: `food-${today}`,
      kind: "nutrition",
      title: `Recovery plate: ${f.name}`,
      body: `${f.benefit} Best: ${f.timing.toLowerCase()}.`,
    });
  }

  // 4. supplement of the day (skips blocked ones)
  const okSupps = supplements.filter((s) => !s.blocked);
  if (okSupps.length) {
    const s = okSupps[doy % okSupps.length];
    out.push({
      id: `supp-${today}`,
      kind: "supplement",
      title: `${s.name} — ${s.dose}`,
      body: `${s.benefit} Timing: ${s.timing.toLowerCase()}.`,
    });
  }

  // 5. rotating medical caution
  const cauts = cautionsFor(health);
  if (cauts.length) {
    const c = cauts[doy % cauts.length];
    out.push({
      id: `caution-${today}`,
      kind: "caution",
      title: `Watch-out: ${c.source}`,
      body: c.text,
    });
  }

  return out;
}
