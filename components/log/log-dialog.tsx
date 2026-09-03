"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useTheme } from "@/lib/state/theme";
import { burstConfetti } from "@/components/fx/confetti";
import { useApp } from "@/lib/state/store";
import {
  INTENSITIES,
  MUSCLES,
  MUSCLE_KEYS,
  SPLITS,
  SPLIT_KEYS,
  SPLIT_MUSCLES,
} from "@/lib/domain/muscles";
import { colorFor, readiness } from "@/lib/domain/recovery";
import type { Intensity, MuscleKey } from "@/lib/domain/types";
import { cn, nowLocalInput } from "@/lib/utils";

export function LogWorkoutDialog() {
  const {
    logOpen,
    logDraft,
    closeLog,
    addSession,
    sessions,
    settings,
    now,
  } = useApp();
  const { resolved } = useTheme();
  const { toast } = useToast();

  const [muscles, setMuscles] = useState<MuscleKey[]>([]);
  const [intensity, setIntensity] = useState<Intensity>("moderate");
  const [when, setWhen] = useState(nowLocalInput());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (logOpen) {
      setMuscles(logDraft);
      setIntensity("moderate");
      setWhen(nowLocalInput());
      setNote("");
      setError(null);
    }
  }, [logOpen, logDraft]);

  const toggle = (k: MuscleKey) => {
    setError(null);
    setMuscles((prev) =>
      prev.includes(k) ? prev.filter((m) => m !== k) : [...prev, k]
    );
  };

  const submit = () => {
    if (!muscles.length) {
      setError("Select at least one muscle group.");
      return;
    }
    const ts = new Date(when).getTime();
    addSession({
      ts: Number.isNaN(ts) ? Date.now() : ts,
      muscles,
      intensity,
      note: note.trim() || undefined,
    });
    toast("Session logged — recovery map updated");
    burstConfetti();
    closeLog();
  };

  return (
    <Dialog
      open={logOpen}
      onClose={closeLog}
      title="Log workout"
      description="What did you train?"
      wide
      footer={
        <>
          <Button variant="ghost" onClick={closeLog}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            <Zap size={15} /> Log session
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* quick splits */}
        <div className="flex flex-wrap gap-2">
          {SPLIT_KEYS.map((sk) => (
            <Button
              key={sk}
              size="sm"
              variant="outline"
              onClick={() => {
                setError(null);
                setMuscles(SPLIT_MUSCLES[sk]);
              }}
            >
              {SPLITS[sk].name}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setMuscles([])}>
            Clear
          </Button>
        </div>

        {/* muscle chips */}
        <div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Muscle groups">
            {MUSCLE_KEYS.map((k) => {
              const on = muscles.includes(k);
              const col = colorFor(
                readiness(k, sessions, settings, now).pct,
                resolved === "dark"
              );
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(k)}
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all duration-200",
                    on
                      ? "border-brand/60 bg-brand/10 text-ink shadow-[0_0_0_1px_rgb(var(--brand-rgb)/0.25)]"
                      : "border-line bg-surface2 text-muted hover:-translate-y-px hover:border-line-strong hover:text-ink"
                  )}
                >
                  <i
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ background: col, boxShadow: `0 0 5px ${col}` }}
                  />
                  {MUSCLES[k].name}
                </button>
              );
            })}
          </div>
          {error && (
            <p role="alert" className="mt-2 text-xs font-semibold text-danger">
              {error}
            </p>
          )}
        </div>

        {/* intensity + time */}
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Intensity"
            value={intensity}
            onChange={setIntensity}
            options={INTENSITIES.map((i) => ({
              value: i,
              label: i.charAt(0).toUpperCase() + i.slice(1),
            }))}
          />
          <Input
            type="datetime-local"
            aria-label="Session date and time"
            value={when}
            max={nowLocalInput()}
            onChange={(e) => setWhen(e.target.value)}
            className="w-auto font-mono text-xs"
          />
        </div>

        <Input
          placeholder="Optional note — e.g. 'New PR on bench 80kg'"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={140}
          aria-label="Session note"
        />
      </div>
    </Dialog>
  );
}
