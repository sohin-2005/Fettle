"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Apple,
  CalendarClock,
  Camera,
  HeartPulse,
  PersonStanding,
  ShieldCheck,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import { FettleMark } from "@/components/brand/logo";
import { BodyMap } from "@/components/body/body-map";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/state/theme";
import { EMPTY_HEALTH } from "@/lib/domain/health";
import type { Session } from "@/lib/domain/types";
import { APP_VERSION } from "@/lib/constants";
import { uid } from "@/lib/utils";

/* verified free animations — LottieFiles CDN (Lottie Simple License) */
const ANIM_LIFT =
  "https://assets-v2.lottiefiles.com/a/1fd855cc-118a-11ee-82c0-1b049d51bb3e/ptREDbcZG4.mp4";
const ANIM_PREP =
  "https://assets-v2.lottiefiles.com/a/3fb00176-1165-11ee-be28-436955ee91f0/wZT2PyI3yP.mp4";

const fadeUp = {
  initial: { opacity: 0, y: 26 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.55, ease: [0.2, 0.8, 0.2, 1] as const },
};

export default function WelcomePage() {
  const router = useRouter();
  const { resolved } = useTheme();
  const dark = resolved === "dark";

  useEffect(() => {
    try {
      localStorage.setItem("fettle.visited", "1");
    } catch {}
  }, []);

  /* live demo: simulate time passing so the map visibly recovers */
  const base = useMemo(() => Date.now(), []);
  const demo: Session[] = useMemo(() => {
    const h = 36e5;
    return [
      { id: uid(), ts: base - 10 * h, muscles: ["chest", "shoulders", "triceps"], intensity: "intense" },
      { id: uid(), ts: base - 34 * h, muscles: ["back", "traps", "biceps", "forearms"], intensity: "moderate" },
      { id: uid(), ts: base - 58 * h, muscles: ["quads", "hamstrings", "glutes", "calves"], intensity: "intense" },
      { id: uid(), ts: base - 20 * h, muscles: ["abs", "lowerback"], intensity: "light" },
    ];
  }, [base]);
  const [simH, setSimH] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSimH((s) => (s + 3) % 110), 350);
    return () => clearInterval(t);
  }, []);

  const start = (to: string) => {
    try {
      localStorage.setItem("fettle.visited", "1");
      localStorage.setItem("fettle.onboard.pending", "1");
    } catch {}
    router.push(to);
  };

  return (
    <div className="relative overflow-x-hidden">
      <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[560px]" />
      <div className="pointer-events-none absolute -left-32 top-24 h-96 w-96 rounded-full bg-brand/15 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 top-64 h-80 w-80 rounded-full bg-brand2/15 blur-[110px]" />

      {/* nav */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <FettleMark className="h-10 w-10 -rotate-3 border border-line shadow-soft" />
          <span className="text-[16px] font-extrabold tracking-[0.22em]">
            FET<span className="gradient-text-animated">TLE</span>
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="ghost" size="sm" onClick={() => start("/login")}>
            Sign in
          </Button>
          <Button variant="primary" size="sm" onClick={() => start("/")}>
            Open the app
          </Button>
        </div>
      </header>

      {/* ============ hero ============ */}
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 lg:grid-cols-2">
        <div>
          <motion.p
            {...fadeUp}
            className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/5 px-3.5 py-1.5 text-[12px] font-bold text-brand"
          >
            <Sparkles size={13} /> Recovery-aware training, finally visual
          </motion.p>
          <motion.h1
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.08 }}
            className="mt-5 text-[42px] font-extrabold leading-[1.06] tracking-tight sm:text-[52px]"
          >
            Stop guessing.
            <br />
            Train what&apos;s <span className="gradient-text-animated">ready</span>.
          </motion.h1>
          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.16 }}
            className="mt-5 max-w-md text-[16px] leading-relaxed text-muted"
          >
            Log what you trained. Watch every muscle recover in real time on a
            living body map. Get told exactly what to hit today — around your
            injuries, your conditions, your life.
          </motion.p>
          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button variant="primary" size="lg" onClick={() => start("/login")}>
              <Zap size={16} /> Start free
            </Button>
            <Button variant="outline" size="lg" onClick={() => start("/")}>
              Try it — no account <ArrowRight size={15} />
            </Button>
          </motion.div>
          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.3 }}
            className="mt-5 flex items-center gap-1.5 text-[12px] text-muted2"
          >
            <ShieldCheck size={13} /> Local-first · your data stays yours · no
            credit card, ever
          </motion.p>
        </div>

        {/* live map demo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          className="relative mx-auto w-full max-w-[400px]"
        >
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-lift">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Live recovery map
              </p>
              <span className="flex items-center gap-1.5 font-mono text-[10.5px] text-brand2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand2" />
                +{simH}h simulated
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <BodyMap
                view="front"
                sessions={demo}
                settings={{ recoveryOverrides: {} }}
                now={base + simH * 36e5}
                dark={dark}
                health={EMPTY_HEALTH}
              />
              <BodyMap
                view="back"
                sessions={demo}
                settings={{ recoveryOverrides: {} }}
                now={base + simH * 36e5}
                dark={dark}
                health={EMPTY_HEALTH}
              />
            </div>
            <p className="mt-3 text-center text-[11.5px] text-muted2">
              Red = fatigued · Green = ready. Watch it heal in fast-forward.
            </p>
          </div>
          <motion.div
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute -left-5 top-10 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-lift"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Today</p>
            <p className="text-[13px] font-extrabold">🔥 Pull Day</p>
          </motion.div>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 3.6, repeat: Infinity, delay: 0.6 }}
            className="absolute -right-4 bottom-16 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-lift"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Chest ready</p>
            <p className="font-mono text-[13px] font-bold text-ok">Tue ~6 PM</p>
          </motion.div>
        </motion.div>
      </section>

      {/* ============ how it works ============ */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-16">
        <motion.h2 {...fadeUp} className="text-center text-[28px] font-extrabold tracking-tight">
          Three steps. Every day.
        </motion.h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {[
            { n: "01", t: "Log in 10 seconds", b: "Tap the muscles you trained, pick an intensity. Done. No sets, no spreadsheets — unless you want the note field.", anim: ANIM_PREP },
            { n: "02", t: "Watch recovery live", b: "Each muscle's clock ticks based on your recovery windows and session intensity. The map goes red → amber → green.", anim: null },
            { n: "03", t: "Train what's green", b: "Fettle scores push / pull / legs by readiness, plans your week, and flags watch-outs from your injury history.", anim: ANIM_LIFT },
          ].map((s, i) => (
            <motion.div
              key={s.n}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.1 }}
              className="group rounded-3xl border border-line bg-surface p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
            >
              {s.anim ? (
                <div className="mb-4 h-36 overflow-hidden rounded-2xl bg-white">
                  <video
                    src={s.anim}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => ((e.target as HTMLVideoElement).parentElement!.style.display = "none")}
                  />
                </div>
              ) : (
                <div className="mb-4 grid h-36 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand/15 via-brand2/10 to-transparent">
                  <PersonStanding size={52} className="text-brand transition-transform duration-500 group-hover:scale-110" />
                </div>
              )}
              <p className="font-mono text-[11px] font-bold text-brand2">{s.n}</p>
              <h3 className="mt-1 text-[17px] font-extrabold">{s.t}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{s.b}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============ features ============ */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-16">
        <motion.h2 {...fadeUp} className="text-center text-[28px] font-extrabold tracking-tight">
          Built around <span className="gradient-text-animated">your</span> body
        </motion.h2>
        <motion.p {...fadeUp} className="mx-auto mt-3 max-w-lg text-center text-[14.5px] text-muted">
          Tell Fettle about your injuries, conditions and goals once — every
          suggestion after that is filtered through them.
        </motion.p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: <HeartPulse size={20} />, t: "Injury-aware plans", b: "Bad knee? Fettle warns you before leg day and suggests safer variations." },
            { icon: <Apple size={20} />, t: "Recovery nutrition", b: "Daily food & supplement picks tuned to your goal — and filtered by your medical conditions." },
            { icon: <CalendarClock size={20} />, t: "Auto-planned week", b: "Your next 7 days, drafted from your actual recovery curves. Rest days included." },
            { icon: <Camera size={20} />, t: "Progress photos", b: "Private before/after slider that makes slow progress suddenly visible." },
          ].map((f, i) => (
            <motion.div
              key={f.t}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.08 }}
              className="rounded-3xl border border-line bg-surface p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-lift"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface2 text-brand">
                {f.icon}
              </span>
              <h3 className="mt-4 text-[15.5px] font-extrabold">{f.t}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{f.b}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============ final CTA ============ */}
      <section className="relative z-10 mx-auto max-w-3xl px-5 py-20 text-center">
        <motion.div {...fadeUp} className="relative rounded-3xl border border-line bg-surface p-10 shadow-lift">
          {/* clipped in its own layer — see the note in FocusCard: overflow-hidden
              on a box that also holds the CTA buttons gets scrolled on focus */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
          >
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand/15 blur-3xl" />
            <div className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-brand2/15 blur-3xl" />
          </div>
          <Timer size={26} className="mx-auto text-brand" />
          <h2 className="mt-4 text-[26px] font-extrabold tracking-tight">
            Your muscles are recovering right now.
            <br />
            Start tracking it.
          </h2>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" size="lg" onClick={() => start("/login")}>
              <Zap size={16} /> Create free account
            </Button>
            <Button variant="ghost" size="lg" onClick={() => start("/")}>
              Skip — train locally
            </Button>
          </div>
        </motion.div>
        <p className="mt-8 text-[11.5px] italic text-muted2">
          made with chalk &amp; coffee ·{" "}
          <Link href="/" className="underline-offset-2 hover:underline">
            fettle
          </Link>{" "}
          v{APP_VERSION}
        </p>
      </section>
    </div>
  );
}
