"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";

interface AuthState {
  user: User | null;
  /** initial session check finished */
  ready: boolean;
  /** env vars present */
  configured: boolean;
  signInEmail: (email: string) => Promise<{ ok: boolean; message: string }>;
  signInPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; message: string }>;
  signUpPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; message: string; needsConfirm?: boolean }>;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const configured = supabaseConfigured();

  useEffect(() => {
    const supa = getSupabase();
    if (!supa) {
      setReady(true);
      return;
    }
    supa.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const { data: sub } = supa.auth.onAuthStateChange((_evt, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signInEmail = useCallback(async (email: string) => {
    const supa = getSupabase();
    if (!supa)
      return {
        ok: false,
        message: "Supabase is not configured — add your project URL and anon key to .env.local.",
      };
    const { error } = await supa.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo:
          typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Magic link sent — check your inbox." };
  }, []);

  const signInPassword = useCallback(async (email: string, password: string) => {
    const supa = getSupabase();
    if (!supa) return { ok: false, message: "Supabase is not configured." };
    const { error } = await supa.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Signed in." };
  }, []);

  const signUpPassword = useCallback(async (email: string, password: string) => {
    const supa = getSupabase();
    if (!supa) return { ok: false, message: "Supabase is not configured." };
    const { data, error } = await supa.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo:
          typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    if (error) return { ok: false, message: error.message };
    if (data.session) return { ok: true, message: "Account created." };
    return {
      ok: true,
      needsConfirm: true,
      message: "Account created — confirm it from your inbox.",
    };
  }, []);

  const signOut = useCallback(async () => {
    await getSupabase()?.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      configured,
      signInEmail,
      signInPassword,
      signUpPassword,
      signOut,
    }),
    [user, ready, configured, signInEmail, signInPassword, signUpPassword, signOut]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
