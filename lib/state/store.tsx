"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "./auth";
import { getSupabase } from "@/lib/supabase";
import { EMPTY_HEALTH, type HealthProfile } from "@/lib/domain/health";
import type { Intensity, MuscleKey, Session, Settings } from "@/lib/domain/types";
import { uid } from "@/lib/utils";

const SESSIONS_KEY = "fettle.sessions.v1";
const SETTINGS_KEY = "fettle.settings.v1";
const HEALTH_KEY = "fettle.health.v1";
// migrate from the pre-rebrand keys
const LEGACY_SESSIONS_KEY = "pulse.sessions.v2";
const LEGACY_SETTINGS_KEY = "pulse.settings.v1";

const DEFAULT_SETTINGS: Settings = { recoveryOverrides: {} };

export type SyncState = "off" | "syncing" | "synced" | "error";

interface AppState {
  sessions: Session[];
  settings: Settings;
  hydrated: boolean;
  /** ticking clock, refreshed every 60s so readiness stays live */
  now: number;
  syncState: SyncState;
  addSession: (s: {
    ts: number;
    muscles: MuscleKey[];
    intensity: Intensity;
    note?: string;
  }) => void;
  deleteSessions: (ids: string[]) => void;
  loadDemo: () => void;
  clearAll: () => void;
  exportJson: () => string;
  importJson: (text: string) => { ok: boolean; message: string };
  setRecoveryHours: (key: MuscleKey, hours: number | null) => void;
  /* health / medical profile */
  health: HealthProfile;
  saveHealth: (h: HealthProfile) => void;
  /* onboarding wizard */
  onboardOpen: boolean;
  setOnboardOpen: (open: boolean) => void;
  /* global log dialog */
  logOpen: boolean;
  logDraft: MuscleKey[];
  openLog: (muscles?: MuscleKey[]) => void;
  closeLog: () => void;
}

const AppCtx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

function demoSessions(): Session[] {
  const h = 36e5;
  const now = Date.now();
  const mk = (
    daysAgoH: number,
    muscles: MuscleKey[],
    intensity: Intensity
  ): Session => ({ id: uid(), ts: now - daysAgoH * h, muscles, intensity });
  return [
    mk(20 * 24, ["quads", "hamstrings", "glutes", "calves"], "moderate"),
    mk(18 * 24, ["chest", "shoulders", "triceps"], "intense"),
    mk(16 * 24, ["back", "traps", "biceps", "forearms"], "moderate"),
    mk(14 * 24, ["quads", "glutes", "abs"], "light"),
    mk(11 * 24, ["chest", "shoulders", "triceps", "abs"], "moderate"),
    mk(9 * 24, ["back", "biceps", "forearms"], "intense"),
    mk(7 * 24, ["quads", "hamstrings", "glutes", "calves"], "moderate"),
    mk(5 * 24, ["back", "traps", "biceps", "lowerback"], "intense"),
    mk(4 * 24, ["abs"], "light"),
    mk(2 * 24, ["quads", "hamstrings", "glutes", "calves"], "intense"),
    mk(18, ["chest", "shoulders", "triceps"], "moderate"),
  ];
}

function toRow(s: Session, userId: string) {
  return {
    id: s.id,
    user_id: userId,
    ts: new Date(s.ts).toISOString(),
    muscles: s.muscles,
    intensity: s.intensity,
    note: s.note ?? null,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [health, setHealth] = useState<HealthProfile>(EMPTY_HEALTH);
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [syncState, setSyncState] = useState<SyncState>("off");
  const [logOpen, setLogOpen] = useState(false);
  const [logDraft, setLogDraft] = useState<MuscleKey[]>([]);
  const [onboardOpen, setOnboardOpen] = useState(false);

  const sessionsRef = useRef(sessions);
  const settingsRef = useRef(settings);
  const healthRef = useRef(health);
  const userRef = useRef(user);
  sessionsRef.current = sessions;
  settingsRef.current = settings;
  healthRef.current = health;
  userRef.current = user;

  /* ---------- local hydration ---------- */
  useEffect(() => {
    try {
      const s =
        localStorage.getItem(SESSIONS_KEY) ??
        localStorage.getItem(LEGACY_SESSIONS_KEY);
      if (s) setSessions(JSON.parse(s));
      const st =
        localStorage.getItem(SETTINGS_KEY) ??
        localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (st) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(st) });
      const h = localStorage.getItem(HEALTH_KEY);
      if (h) setHealth({ ...EMPTY_HEALTH, ...JSON.parse(h) });
    } catch {
      /* corrupted storage — start fresh */
    }
    setHydrated(true);
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  /* ---------- local persistence ---------- */
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      localStorage.setItem(HEALTH_KEY, JSON.stringify(health));
    } catch {
      /* storage full / unavailable */
    }
  }, [sessions, settings, health, hydrated]);

  /* ---------- cloud sync (merge on sign-in) ---------- */
  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      setSyncState("off");
      return;
    }
    const supa = getSupabase();
    if (!supa) return;
    let cancelled = false;
    (async () => {
      setSyncState("syncing");
      try {
        const { data: remote, error } = await supa
          .from("sessions")
          .select("id, ts, muscles, intensity, note")
          .eq("user_id", user.id);
        if (error) throw error;

        const map = new Map<string, Session>();
        for (const r of remote ?? []) {
          map.set(String(r.id), {
            id: String(r.id),
            ts: new Date(r.ts as string).getTime(),
            muscles: r.muscles as MuscleKey[],
            intensity: r.intensity as Intensity,
            note: (r.note as string | null) ?? undefined,
          });
        }
        for (const s of sessionsRef.current) map.set(s.id, s);
        const merged = Array.from(map.values()).sort((a, b) => a.ts - b.ts);
        if (!cancelled) setSessions(merged);

        if (merged.length) {
          const { error: upErr } = await supa
            .from("sessions")
            .upsert(merged.map((s) => toRow(s, user.id)));
          if (upErr) throw upErr;
        }

        // settings + health: prefer local if present, otherwise pull remote
        const { data: prof } = await supa
          .from("profiles")
          .select("recovery_overrides, health")
          .eq("id", user.id)
          .maybeSingle();
        const localOv = settingsRef.current.recoveryOverrides;
        const remoteOv = (prof?.recovery_overrides ?? {}) as Settings["recoveryOverrides"];
        if (Object.keys(localOv).length === 0 && Object.keys(remoteOv).length > 0) {
          if (!cancelled) setSettings({ recoveryOverrides: remoteOv });
        }
        const remoteHealth = (prof?.health ?? {}) as Partial<HealthProfile>;
        const localHealth = healthRef.current;
        let mergedHealth = localHealth;
        if (!localHealth.completed && remoteHealth.completed) {
          mergedHealth = { ...EMPTY_HEALTH, ...remoteHealth };
          if (!cancelled) setHealth(mergedHealth);
        }
        await supa.from("profiles").upsert({
          id: user.id,
          recovery_overrides:
            Object.keys(localOv).length > 0 ? localOv : remoteOv,
          health: mergedHealth.completed ? mergedHealth : remoteHealth,
          updated_at: new Date().toISOString(),
        });
        if (!cancelled) setSyncState("synced");
      } catch {
        if (!cancelled) setSyncState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, hydrated]);

  /* ---------- remote write helpers (fire and forget) ---------- */
  const pushSessions = useCallback((rows: Session[]) => {
    const supa = getSupabase();
    const u = userRef.current;
    if (!supa || !u || !rows.length) return;
    supa
      .from("sessions")
      .upsert(rows.map((s) => toRow(s, u.id)))
      .then(({ error }) => setSyncState(error ? "error" : "synced"));
  }, []);

  /** Debounced: the settings screen calls this on every keystroke, and
   *  "restore defaults" calls it once per muscle group in a single tick. */
  const settingsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushSettings = useCallback((ov: Settings["recoveryOverrides"]) => {
    const supa = getSupabase();
    const u = userRef.current;
    if (!supa || !u) return;
    if (settingsTimer.current) clearTimeout(settingsTimer.current);
    settingsTimer.current = setTimeout(() => {
      supa
        .from("profiles")
        .upsert({
          id: u.id,
          recovery_overrides: ov,
          updated_at: new Date().toISOString(),
        })
        .then(({ error }) => setSyncState(error ? "error" : "synced"));
    }, 600);
  }, []);

  useEffect(
    () => () => {
      if (settingsTimer.current) clearTimeout(settingsTimer.current);
    },
    []
  );

  const saveHealth = useCallback((h: HealthProfile) => {
    const next = { ...h, updatedAt: Date.now() };
    setHealth(next);
    const supa = getSupabase();
    const u = userRef.current;
    if (!supa || !u) return;
    supa
      .from("profiles")
      .upsert({ id: u.id, health: next, updated_at: new Date().toISOString() })
      .then(({ error }) => setSyncState(error ? "error" : "synced"));
  }, []);

  const removeRemote = useCallback((ids: string[]) => {
    const supa = getSupabase();
    const u = userRef.current;
    if (!supa || !u || !ids.length) return;
    supa
      .from("sessions")
      .delete()
      .in("id", ids)
      .eq("user_id", u.id)
      .then(({ error }) => setSyncState(error ? "error" : "synced"));
  }, []);

  /* ---------- actions ---------- */
  const addSession: AppState["addSession"] = useCallback(
    (s) => {
      const session: Session = { ...s, id: uid() };
      setSessions((prev) => [...prev, session]);
      setNow(Date.now());
      pushSessions([session]);
    },
    [pushSessions]
  );

  const deleteSessions = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      setSessions((prev) => prev.filter((s) => !set.has(s.id)));
      removeRemote(ids);
    },
    [removeRemote]
  );

  const loadDemo = useCallback(() => {
    const demo = demoSessions();
    setSessions(demo);
    setNow(Date.now());
    pushSessions(demo);
  }, [pushSessions]);

  const clearAll = useCallback(() => {
    const ids = sessionsRef.current.map((s) => s.id);
    setSessions([]);
    setSettings(DEFAULT_SETTINGS);
    setHealth(EMPTY_HEALTH);
    removeRemote(ids);
    pushSettings({});
    // wipe the health profile on the server too, not just locally
    const supa = getSupabase();
    const u = userRef.current;
    if (supa && u) {
      supa
        .from("profiles")
        .upsert({
          id: u.id,
          recovery_overrides: {},
          health: {},
          updated_at: new Date().toISOString(),
        })
        .then(({ error }) => setSyncState(error ? "error" : "synced"));
    }
    try {
      localStorage.removeItem("fettle.onboard.skip");
      localStorage.removeItem("fettle.onboard.done");
    } catch {
      /* storage unavailable */
    }
  }, [removeRemote, pushSettings]);

  const exportJson = useCallback(() => {
    return JSON.stringify(
      {
        app: "fettle",
        version: 1,
        exportedAt: new Date().toISOString(),
        sessions,
        settings,
      },
      null,
      2
    );
  }, [sessions, settings]);

  const importJson = useCallback(
    (text: string) => {
      try {
        const data = JSON.parse(text);
        const list: unknown = Array.isArray(data) ? data : data.sessions;
        if (!Array.isArray(list)) throw new Error("no sessions array");
        const valid = list.filter(
          (s: any) =>
            s && typeof s.ts === "number" && Array.isArray(s.muscles) && s.intensity
        ) as Session[];
        const withIds = valid.map((s) => ({ ...s, id: s.id ?? uid() }));
        setSessions(withIds);
        pushSessions(withIds);
        if (data.settings?.recoveryOverrides) {
          setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
          pushSettings(data.settings.recoveryOverrides);
        }
        return { ok: true, message: `Imported ${valid.length} sessions` };
      } catch {
        return { ok: false, message: "Invalid backup file" };
      }
    },
    [pushSessions, pushSettings]
  );

  const setRecoveryHours = useCallback(
    (key: MuscleKey, hours: number | null) => {
      // Derive the next overrides outside the updater: a state updater must be
      // pure, and under StrictMode React invokes it twice — which fired two
      // network writes per keystroke when pushSettings lived inside it.
      // settingsRef is advanced synchronously so several calls batched into one
      // tick (e.g. "restore defaults" looping over every muscle) compose
      // instead of clobbering each other.
      const overrides = { ...settingsRef.current.recoveryOverrides };
      if (hours === null) delete overrides[key];
      else overrides[key] = hours;
      settingsRef.current = { ...settingsRef.current, recoveryOverrides: overrides };
      setSettings(settingsRef.current);
      pushSettings(overrides);
    },
    [pushSettings]
  );

  const openLog = useCallback((muscles?: MuscleKey[]) => {
    setLogDraft(muscles ?? []);
    setLogOpen(true);
  }, []);
  const closeLog = useCallback(() => setLogOpen(false), []);

  const value = useMemo<AppState>(
    () => ({
      sessions,
      settings,
      hydrated,
      now,
      syncState,
      addSession,
      deleteSessions,
      loadDemo,
      clearAll,
      exportJson,
      importJson,
      setRecoveryHours,
      health,
      saveHealth,
      onboardOpen,
      setOnboardOpen,
      logOpen,
      logDraft,
      openLog,
      closeLog,
    }),
    [
      sessions,
      settings,
      hydrated,
      now,
      syncState,
      addSession,
      deleteSessions,
      loadDemo,
      clearAll,
      exportJson,
      importJson,
      setRecoveryHours,
      health,
      saveHealth,
      onboardOpen,
      logOpen,
      logDraft,
      openLog,
      closeLog,
    ]
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
