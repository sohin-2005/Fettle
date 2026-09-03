"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useSpring, useTransform } from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { FettleMark } from "@/components/brand/logo";
import { useToast } from "@/components/ui/toast";
import { burstConfetti } from "@/components/fx/confetti";
import { useAuth } from "@/lib/state/auth";
import { useApp } from "@/lib/state/store";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup";

/* Neon readiness ring palette — outer→inner */
const RINGS = [
  { r: 60, from: "#FF1E4D", to: "#FF6FA0", frac: 0.9, label: "Train", delay: 0.25 },
  { r: 45, from: "#9BF00A", to: "#E4FF4D", frac: 0.78, label: "Recover", delay: 0.45 },
  { r: 30, from: "#00E0FF", to: "#68F5FF", frac: 0.63, label: "Ready", delay: 0.65 },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, ready, configured, signInEmail, signInPassword, signUpPassword } =
    useAuth();
  const { health } = useApp();
  const { toast } = useToast();

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState<"pw" | "magic" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (ready && user) router.replace("/");
  }, [ready, user, router]);

  const validate = (needPw: boolean): boolean => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return false;
    }
    if (needPw && password.length < 8) {
      setError("Password needs at least 8 characters.");
      return false;
    }
    return true;
  };

  const submitPassword = async () => {
    setError(null);
    setNotice(null);
    if (!validate(true)) return;
    setBusy("pw");
    const res =
      mode === "signin"
        ? await signInPassword(email.trim(), password)
        : await signUpPassword(email.trim(), password);
    setBusy(null);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    if ("needsConfirm" in res && res.needsConfirm) {
      setNotice(
        `Almost there — we emailed ${email.trim()}. Tap the confirmation link, then sign in.`
      );
      setMode("signin");
      return;
    }
    burstConfetti();
    toast(mode === "signin" ? "Welcome back" : "Account created — welcome in");
    if (!health.completed) {
      try {
        localStorage.setItem("fettle.onboard.pending", "1");
      } catch {}
    }
    router.replace("/");
  };

  const submitMagic = async () => {
    setError(null);
    setNotice(null);
    if (!validate(false)) return;
    setBusy("magic");
    const res = await signInEmail(email.trim());
    setBusy(null);
    if (res.ok) setNotice(`Magic link sent to ${email.trim()} — check your inbox.`);
    else setError(res.message);
  };

  return (
    <div className="noise relative min-h-screen overflow-hidden bg-[#030305] text-white">
      {/* ambient light */}
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[#FF1E4D]/[0.12] blur-[150px]" />
      <div className="pointer-events-none absolute -bottom-52 left-1/3 h-[460px] w-[460px] rounded-full bg-[#00E0FF]/[0.1] blur-[140px]" />
      <div className="pointer-events-none absolute -left-24 top-1/2 h-[400px] w-[400px] rounded-full bg-[#9BF00A]/[0.07] blur-[140px]" />

      {/* top bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-7">
        <Link href="/welcome" className="flex items-center gap-3" aria-label="Fettle home">
          <FettleMark className="h-9 w-9 rounded-xl" />
          <span className="text-[15px] font-bold tracking-[0.28em]">FETTLE</span>
        </Link>
        <Link
          href="/"
          className="group flex items-center gap-1 text-[13px] font-semibold text-white/50 transition-colors hover:text-white"
        >
          Continue without an account
          <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-88px)] max-w-6xl items-center gap-16 px-6 py-12 lg:grid-cols-[1.05fr_0.95fr]">
        {/* ============ rings hero ============ */}
        <section className="order-2 hidden lg:order-1 lg:flex lg:flex-col lg:items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative"
          >
            <ActivityRings size={380} />

            {/* orbiting muscle chips */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3.6, repeat: Infinity }}
              className="absolute -right-2 top-6 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2 backdrop-blur-xl"
            >
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/40">Chest</p>
              <p className="font-mono text-[13px] font-bold text-[#E4FF4D]">Ready</p>
            </motion.div>
            <motion.div
              animate={{ y: [0, 11, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, delay: 0.8 }}
              className="absolute -left-4 bottom-10 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2 backdrop-blur-xl"
            >
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/40">Quads</p>
              <p className="font-mono text-[13px] font-bold text-[#FF6FA0]">62% · Tue</p>
            </motion.div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
            className="mt-10 text-center text-[42px] font-extrabold leading-[1.05] tracking-[-0.02em]"
          >
            Read your body
            <br />
            <span className="bg-gradient-to-r from-[#FF1E4D] via-[#E4FF4D] to-[#00E0FF] bg-clip-text text-transparent">
              before you train it.
            </span>
          </motion.h1>

          {/* legend */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.5 }}
            className="mt-7 flex items-center gap-6"
          >
            {RINGS.map((ring, i) => (
              <div key={ring.label} className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full"
                  style={{
                    background: `linear-gradient(135deg, ${ring.from}, ${ring.to})`,
                    boxShadow: `0 0 14px ${ring.from}`,
                  }}
                />
                <div>
                  <p className="text-[13px] font-bold leading-none">{ring.label}</p>
                  <p className="mt-1 font-mono text-[10px] text-white/40">
                    {i === 0 ? "log the work" : i === 1 ? "watch it heal" : "hit green"}
                  </p>
                </div>
              </div>
            ))}
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4 }}
            className="mt-8 flex items-center gap-2 text-[12px] text-white/30"
          >
            <ShieldCheck size={13} /> Local-first. Your body&apos;s data belongs to you.
          </motion.p>
        </section>

        {/* ============ glass auth card ============ */}
        <section className="order-1 mx-auto w-full max-w-[420px] lg:order-2">
          {/* mobile mini-hero */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <ActivityRings size={200} />
            <h1 className="mt-5 text-center text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
              Read your body
              <br />
              <span className="bg-gradient-to-r from-[#FF1E4D] via-[#E4FF4D] to-[#00E0FF] bg-clip-text text-transparent">
                before you train it.
              </span>
            </h1>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
            className="sheen rounded-[28px] border border-white/[0.09] bg-white/[0.04] p-7 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            <h2 className="text-[22px] font-extrabold tracking-tight">
              {mode === "signin" ? "Welcome back." : "Start your first ring."}
            </h2>
            <p className="mt-1 text-[13px] text-white/45">
              {mode === "signin"
                ? "Your recovery map, on every device."
                : "Free forever. Local-first. No card."}
            </p>

            {!configured ? (
              <div className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-[13px] leading-relaxed text-white/55">
                <p className="font-semibold text-white">Cloud sync isn&apos;t connected yet.</p>
                <p>
                  Add your Supabase URL + anon key to{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px]">.env.local</code>, run{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px]">supabase/schema.sql</code>,
                  and restart the dev server.
                </p>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 font-bold text-[#D9FF57] transition-opacity hover:opacity-80"
                >
                  Keep training locally <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <>
                {/* segmented control */}
                <div className="mt-6 grid grid-cols-2 rounded-full border border-white/[0.08] bg-black/30 p-1">
                  {(["signin", "signup"] as Mode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setMode(m);
                        setError(null);
                        setNotice(null);
                      }}
                      aria-pressed={mode === m}
                      className={cn(
                        "relative rounded-full py-2 text-[13px] font-bold transition-colors",
                        mode === m ? "text-black" : "text-white/50 hover:text-white"
                      )}
                    >
                      {mode === m && (
                        <motion.span
                          layoutId="apple-auth-mode"
                          className="absolute inset-0 rounded-full bg-white"
                          transition={{ type: "spring", stiffness: 480, damping: 36 }}
                        />
                      )}
                      <span className="relative z-10">
                        {m === "signin" ? "Sign In" : "Create Account"}
                      </span>
                    </button>
                  ))}
                </div>

                {/* iOS grouped input list */}
                <div className="mt-5 overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.05] divide-y divide-white/[0.07]">
                  <div className="flex items-center gap-3 px-4">
                    <Mail size={15} className="flex-none text-white/35" />
                    <input
                      type="email"
                      placeholder="Email"
                      aria-label="Email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError(null);
                      }}
                      className="h-[52px] w-full bg-transparent text-[15px] text-white outline-none placeholder:text-white/30"
                    />
                  </div>
                  <div className="flex items-center gap-3 px-4">
                    <Lock size={15} className="flex-none text-white/35" />
                    <input
                      type={showPw ? "text" : "password"}
                      placeholder={mode === "signup" ? "Password · 8+ characters" : "Password"}
                      aria-label="Password"
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError(null);
                      }}
                      onKeyDown={(e) => e.key === "Enter" && submitPassword()}
                      className="h-[52px] w-full bg-transparent text-[15px] text-white outline-none placeholder:text-white/30"
                    />
                    <button
                      type="button"
                      aria-label={showPw ? "Hide password" : "Show password"}
                      onClick={() => setShowPw((s) => !s)}
                      className="flex-none text-white/35 transition-colors hover:text-white"
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: "auto", marginTop: 12 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="text-[12.5px] font-semibold text-[#FF7B9C]"
                    >
                      {error}
                    </motion.p>
                  )}
                  {notice && (
                    <motion.p
                      role="status"
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: "auto", marginTop: 12 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="rounded-xl border border-[#D9FF57]/25 bg-[#D9FF57]/[0.07] px-3.5 py-2.5 text-[12.5px] font-medium text-[#D9FF57]"
                    >
                      {notice}
                    </motion.p>
                  )}
                </AnimatePresence>

                {/* CTA */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={busy !== null}
                  onClick={submitPassword}
                  className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A8F02B] to-[#D9FF57] text-[15px] font-extrabold text-black shadow-[0_10px_36px_-8px_rgba(168,240,43,0.55)] transition-all hover:brightness-105 disabled:opacity-50"
                >
                  {busy === "pw" ? (
                    <RefreshCw size={17} className="animate-spin" />
                  ) : mode === "signin" ? (
                    <>Sign In <ArrowRight size={16} /></>
                  ) : (
                    <>Create Account <Sparkles size={16} /></>
                  )}
                </motion.button>

                <div className="my-4 flex items-center gap-3">
                  <span className="h-px flex-1 bg-white/[0.08]" />
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-white/25">or</span>
                  <span className="h-px flex-1 bg-white/[0.08]" />
                </div>

                <button
                  disabled={busy !== null}
                  onClick={submitMagic}
                  className="flex h-[48px] w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] text-[13.5px] font-bold text-white transition-all hover:bg-white/[0.08] disabled:opacity-50"
                >
                  {busy === "magic" ? (
                    <RefreshCw size={15} className="animate-spin" />
                  ) : (
                    <>
                      <Mail size={15} /> Email me a magic link
                    </>
                  )}
                </button>

                <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-white/30">
                  <ShieldCheck size={12} /> Local sessions merge into your account on
                  first sign-in.
                </p>
              </>
            )}
          </motion.div>

          <p className="mt-6 text-center text-[12.5px] text-white/35">
            Just exploring?{" "}
            <Link href="/" className="font-bold text-white underline-offset-4 transition-colors hover:text-[#D9FF57] hover:underline">
              Open Fettle without an account
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}

/* ============================================================
   Glowing neon readiness rings
   ============================================================ */

function ActivityRings({ size = 220 }: { size?: number }) {
  const pct = useSpring(0, { stiffness: 40, damping: 18 });
  const display = useTransform(pct, (v) => `${Math.round(v)}`);

  useEffect(() => {
    const t = setTimeout(() => pct.set(86), 500);
    return () => clearTimeout(t);
  }, [pct]);

  const numSize = Math.round(size * 0.24);

  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      {/* deep bloom backdrop */}
      <div
        aria-hidden="true"
        className="ring-glow absolute inset-[-30%] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,30,77,0.30), rgba(155,240,10,0.16) 42%, rgba(0,224,255,0.14) 62%, transparent 74%)",
          filter: "blur(38px)",
        }}
      />
      {/* dark inner well */}
      <div
        aria-hidden="true"
        className="absolute inset-[26%] rounded-full"
        style={{ background: "radial-gradient(circle, #0a0a0e 45%, transparent 78%)" }}
      />

      {/* slow orbit so the arc gaps drift */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
      >
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <defs>
            {RINGS.map((ring) => (
              <linearGradient key={ring.label} id={`ring-${ring.label}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={ring.from} />
                <stop offset="100%" stopColor={ring.to} />
              </linearGradient>
            ))}
            <filter id="ring-bloom" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="3.4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {RINGS.map((ring) => {
            const C = 2 * Math.PI * ring.r;
            return (
              <g key={ring.label}>
                {/* faint track */}
                <circle
                  cx="80"
                  cy="80"
                  r={ring.r}
                  fill="none"
                  stroke={ring.from}
                  strokeOpacity="0.12"
                  strokeWidth="9.5"
                />
                {/* glowing progress arc */}
                <motion.circle
                  cx="80"
                  cy="80"
                  r={ring.r}
                  fill="none"
                  stroke={`url(#ring-${ring.label})`}
                  strokeWidth="9.5"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  filter="url(#ring-bloom)"
                  initial={{ strokeDashoffset: C }}
                  animate={{ strokeDashoffset: C * (1 - ring.frac) }}
                  transition={{
                    duration: 1.7,
                    delay: ring.delay,
                    ease: [0.25, 0.8, 0.25, 1],
                  }}
                />
              </g>
            );
          })}
        </svg>
      </motion.div>

      {/* center readout */}
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p
            className="font-bold leading-none tracking-tight text-white"
            style={{
              fontSize: numSize,
              textShadow: "0 0 22px rgba(255,255,255,0.35)",
            }}
          >
            <motion.span>{display}</motion.span>
            <span className="font-semibold text-white/45" style={{ fontSize: numSize * 0.5 }}>
              %
            </span>
          </p>
          <p
            className="mt-2 font-bold uppercase text-white/40"
            style={{ fontSize: Math.max(8, numSize * 0.16), letterSpacing: "0.34em" }}
          >
            readiness
          </p>
        </div>
      </div>
    </div>
  );
}
