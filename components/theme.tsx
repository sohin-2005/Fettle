"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ThemePref = "light" | "dark" | "system";

interface ThemeState {
  theme: ThemePref;
  resolved: "light" | "dark";
  setTheme: (t: ThemePref) => void;
  toggle: () => void;
}

const ThemeCtx = createContext<ThemeState | null>(null);

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}

const KEY = "fettle.theme";
const LEGACY_KEY = "pulse.theme";

function systemDark(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePref>("system");
  const [resolved, setResolved] = useState<"light" | "dark">("dark");

  const apply = useCallback((pref: ThemePref, animate: boolean) => {
    const dark = pref === "dark" || (pref === "system" && systemDark());
    const root = document.documentElement;
    if (animate) {
      root.classList.add("theme-transition");
      window.setTimeout(() => root.classList.remove("theme-transition"), 450);
    }
    root.classList.toggle("dark", dark);
    setResolved(dark ? "dark" : "light");
  }, []);

  useEffect(() => {
    let stored: ThemePref = "system";
    try {
      const s = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
      if (s === "light" || s === "dark" || s === "system") stored = s;
    } catch {}
    setThemeState(stored);
    apply(stored, false);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      try {
        const cur = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
        if (!cur || cur === "system") apply("system", true);
      } catch {}
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [apply]);

  const setTheme = useCallback(
    (t: ThemePref) => {
      setThemeState(t);
      try {
        localStorage.setItem(KEY, t);
      } catch {}
      apply(t, true);
    },
    [apply]
  );

  const toggle = useCallback(() => {
    setTheme(resolved === "dark" ? "light" : "dark");
  }, [resolved, setTheme]);

  const value = useMemo(
    () => ({ theme, resolved, setTheme, toggle }),
    [theme, resolved, setTheme, toggle]
  );

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
