"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, Plus, RotateCcw, X } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const PRESETS = [60, 90, 120, 180];
const DEFAULT_SECS = 90;
const R = 44;
const C = 2 * Math.PI * R;

/** "90" -> "1m 30s", "60" -> "1m", "45" -> "45s" */
function fmtPreset(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  if (!m) return `${s}s`;
  return s ? `${m}m ${s}s` : `${m}m`;
}

function chime() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    // one AudioContext per chime; browsers cap how many can stay open, so
    // close it once the last note has finished playing
    const play = (freq: number, at: number, dur: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + dur + 0.05);
    };
    play(880, 0, 0.2);
    play(1318, 0.24, 0.35);
    setTimeout(() => void ctx.close().catch(() => {}), 1500);
  } catch {
    /* audio unavailable (blocked autoplay, no Web Audio, …) */
  }
}

export function RestTimer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [total, setTotal] = useState(DEFAULT_SECS);
  const [remaining, setRemaining] = useState(DEFAULT_SECS);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  /** Guards the end-of-rest chime: the 200ms tick can fire again before the
   *  `running` state flip tears the interval down, which double-rang it. */
  const firedRef = useRef(false);

  const start = useCallback((secs: number) => {
    setTotal(secs);
    setRemaining(secs);
    endAt.current = Date.now() + secs * 1000;
    firedRef.current = false;
    setRunning(true);
  }, []);

  useEffect(() => {
    if (open) start(DEFAULT_SECS);
    else setRunning(false);
  }, [open, start]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0 && !firedRef.current) {
        firedRef.current = true;
        setRunning(false);
        chime();
        toast("Rest over — next set!", "info");
      }
    }, 200);
    return () => clearInterval(t);
  }, [running, toast]);

  const pause = () => setRunning(false);

  const resume = () => {
    endAt.current = Date.now() + remaining * 1000;
    setRunning(true);
  };

  const addThirty = () => {
    const next = remaining + 30;
    setRemaining(next);
    setTotal((t) => Math.max(t, next));
    endAt.current = Date.now() + next * 1000;
    // adding time after the bell re-arms it and resumes the countdown
    firedRef.current = false;
    setRunning(true);
  };

  const mm = Math.floor(remaining / 60);
  const ss = String(remaining % 60).padStart(2, "0");
  const frac = total > 0 ? remaining / total : 0;
  const urgent = running && remaining <= 10 && remaining > 0;
  const done = remaining === 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          aria-label="Rest timer"
          initial={{ opacity: 0, y: 40, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          className="fixed bottom-5 left-5 z-[65] w-[228px] rounded-2xl border border-line-strong bg-surface p-4 shadow-lift"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">
              Rest timer
            </p>
            <button
              aria-label="Close rest timer"
              onClick={onClose}
              className="text-muted2 transition-colors hover:text-ink"
            >
              <X size={14} />
            </button>
          </div>

          <div className="relative mx-auto mt-3 h-[124px] w-[124px]">
            <motion.svg
              viewBox="0 0 100 100"
              className="h-full w-full"
              animate={urgent ? { scale: [1, 1.04, 1] } : { scale: 1 }}
              transition={
                urgent ? { duration: 1, repeat: Infinity } : { duration: 0.2 }
              }
            >
              <circle
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke="var(--surface-2)"
                strokeWidth="7"
              />
              <circle
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke={urgent || done ? "var(--danger)" : "var(--brand)"}
                strokeWidth="7"
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - frac)}
                style={{ transition: "stroke-dashoffset 0.25s linear, stroke 0.3s" }}
              />
            </motion.svg>
            <div className="absolute inset-0 grid place-items-center">
              <p
                className={cn(
                  "font-mono text-[26px] font-semibold tabular-nums",
                  urgent && "text-danger",
                  done && "text-ok"
                )}
                role="timer"
                aria-live={urgent ? "assertive" : "off"}
              >
                {done ? "GO!" : `${mm}:${ss}`}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-center gap-2">
            <button
              aria-label={running ? "Pause" : "Resume"}
              onClick={running ? pause : resume}
              disabled={done}
              className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#0ea5b7] to-[#6366f1] text-white shadow-soft transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
            >
              {running ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
            </button>
            <button
              aria-label="Add 30 seconds"
              onClick={addThirty}
              className="flex h-9 items-center gap-1 rounded-full border border-line bg-surface2 px-3 text-xs font-bold text-muted transition-colors hover:text-ink"
            >
              <Plus size={13} /> 30s
            </button>
            <button
              aria-label="Restart"
              onClick={() => start(total)}
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface2 text-muted transition-colors hover:text-ink"
            >
              <RotateCcw size={14} />
            </button>
          </div>

          <div className="mt-3 flex justify-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => start(p)}
                className={cn(
                  "rounded-lg border px-2 py-1 font-mono text-[10.5px] font-semibold transition-colors",
                  total === p
                    ? "border-brand/50 bg-brand/10 text-brand"
                    : "border-line text-muted2 hover:text-ink"
                )}
              >
                {fmtPreset(p)}
              </button>
            ))}
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
