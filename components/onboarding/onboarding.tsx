"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { burstConfetti } from "@/components/fx/confetti";
import { useApp } from "@/lib/state/store";
import {
  CONDITIONS,
  EXPERIENCE,
  GOALS,
  INJURY_AREAS,
  type HealthProfile,
} from "@/lib/domain/health";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "About you", icon: UserRound },
  { title: "Medical conditions", icon: Stethoscope },
  { title: "Past injuries", icon: HeartPulse },
  { title: "All set", icon: Check },
];

export function OnboardingWizard() {
  const { onboardOpen, setOnboardOpen, health, saveHealth } = useApp();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<HealthProfile>(health);

  useEffect(() => {
    if (onboardOpen) {
      setDraft(health);
      setStep(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboardOpen]);

  const patch = (p: Partial<HealthProfile>) =>
    setDraft((d) => ({ ...d, ...p }));

  const toggleIn = (key: "conditions" | "injuries", id: string) =>
    setDraft((d) => ({
      ...d,
      [key]: d[key].includes(id)
        ? d[key].filter((x) => x !== id)
        : [...d[key], id],
    }));

  const finish = () => {
    saveHealth({ ...draft, completed: true });
    try {
      localStorage.setItem("fettle.onboard.done", "1");
    } catch {}
    setOnboardOpen(false);
    burstConfetti();
    toast("Health profile saved — your plan now knows your body");
  };

  const skip = () => {
    try {
      localStorage.setItem("fettle.onboard.skip", "1");
    } catch {}
    setOnboardOpen(false);
  };

  return (
    <Dialog
      open={onboardOpen}
      onClose={skip}
      title="Set up your training profile"
      description="60 seconds — Fettle uses this to plan safer workouts and smarter recovery."
      wide
      footer={
        <>
          {/* available on the review step too — you should be able to go back
              and correct an answer before committing the profile */}
          {step > 0 && (
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft size={14} /> Back
            </Button>
          )}
          {step < 2 && (
            <Button variant="ghost" onClick={skip}>
              Skip for now
            </Button>
          )}
          {step < 3 ? (
            <Button variant="primary" onClick={() => setStep((s) => s + 1)}>
              Continue <ArrowRight size={14} />
            </Button>
          ) : (
            <Button variant="primary" onClick={finish}>
              <Check size={15} /> Save profile
            </Button>
          )}
        </>
      }
    >
      {/* step indicator */}
      <div className="mb-5 flex items-center gap-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  "grid h-8 w-8 flex-none place-items-center rounded-full border text-[13px] transition-all duration-300",
                  i < step
                    ? "border-ok bg-ok/15 text-ok"
                    : i === step
                    ? "border-brand bg-brand/10 text-brand shadow-glow-brand"
                    : "border-line bg-surface2 text-muted2"
                )}
              >
                {i < step ? <Check size={14} /> : <Icon size={14} />}
              </span>
              {i < STEPS.length - 1 && (
                <span
                  className={cn(
                    "h-px flex-1 transition-colors duration-500",
                    i < step ? "bg-ok/50" : "bg-line"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -28 }}
          transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          className="min-h-[260px]"
        >
          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Name (optional)"
                  aria-label="Name"
                  value={draft.name ?? ""}
                  onChange={(e) => patch({ name: e.target.value })}
                />
                <Input
                  type="number"
                  placeholder="Age"
                  aria-label="Age"
                  min={13}
                  max={100}
                  value={draft.age ?? ""}
                  onChange={(e) =>
                    patch({ age: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
                <Input
                  type="number"
                  placeholder="Height (cm)"
                  aria-label="Height in centimeters"
                  min={100}
                  max={250}
                  value={draft.heightCm ?? ""}
                  onChange={(e) =>
                    patch({ heightCm: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
                <Input
                  type="number"
                  placeholder="Weight (kg)"
                  aria-label="Weight in kilograms"
                  min={30}
                  max={300}
                  value={draft.weightKg ?? ""}
                  onChange={(e) =>
                    patch({ weightKg: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
                <Select
                  aria-label="Sex"
                  value={draft.sex ?? ""}
                  onChange={(e) =>
                    patch({ sex: (e.target.value || undefined) as HealthProfile["sex"] })
                  }
                >
                  <option value="">Sex (optional)</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </Select>
                <Select
                  aria-label="Training experience"
                  value={draft.experience ?? ""}
                  onChange={(e) =>
                    patch({
                      experience: (e.target.value || undefined) as HealthProfile["experience"],
                    })
                  }
                >
                  <option value="">Experience</option>
                  {EXPERIENCE.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <p className="mb-2 text-[13px] font-semibold">Main goal</p>
                <div className="flex flex-wrap gap-2">
                  {GOALS.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => patch({ goal: g.id })}
                      aria-pressed={draft.goal === g.id}
                      className={cn(
                        "rounded-full border px-4 py-2 text-[13px] font-semibold transition-all",
                        draft.goal === g.id
                          ? "border-brand/60 bg-brand/10 text-ink shadow-glow-brand"
                          : "border-line bg-surface2 text-muted hover:text-ink"
                      )}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <p className="text-[13px] leading-relaxed text-muted">
                Anything here changes the advice you get — flagged supplements,
                training watch-outs, safer suggestions. Leave empty if none.
              </p>
              <div className="flex flex-wrap gap-2">
                {CONDITIONS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => toggleIn("conditions", c.id)}
                    aria-pressed={draft.conditions.includes(c.id)}
                    className={cn(
                      "rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all",
                      draft.conditions.includes(c.id)
                        ? "border-warn/60 bg-warn/10 text-ink"
                        : "border-line bg-surface2 text-muted hover:text-ink"
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <Input
                placeholder="Anything else your plan should know? (optional)"
                aria-label="Other medical notes"
                value={draft.conditionsNote ?? ""}
                onChange={(e) => patch({ conditionsNote: e.target.value })}
                maxLength={200}
              />
              <p className="flex items-center gap-1.5 text-[11px] text-muted2">
                <ShieldCheck size={12} /> Stored on your device (and your own
                Supabase if signed in). Never shared.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-[13px] leading-relaxed text-muted">
                Past or nagging injuries — Fettle will warn you whenever a
                planned workout loads that area.
              </p>
              <div className="flex flex-wrap gap-2">
                {INJURY_AREAS.map((i) => (
                  <button
                    key={i.id}
                    onClick={() => toggleIn("injuries", i.id)}
                    aria-pressed={draft.injuries.includes(i.id)}
                    className={cn(
                      "rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all",
                      draft.injuries.includes(i.id)
                        ? "border-danger/60 bg-danger/10 text-ink"
                        : "border-line bg-surface2 text-muted hover:text-ink"
                    )}
                  >
                    {i.name}
                  </button>
                ))}
              </div>
              <Input
                placeholder="Details — e.g. 'left knee ACL, 2022' (optional)"
                aria-label="Injury details"
                value={draft.injuriesNote ?? ""}
                onChange={(e) => patch({ injuriesNote: e.target.value })}
                maxLength={200}
              />
            </div>
          )}

          {step === 3 && (
            <div className="py-2 text-center">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
                className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-ok/30 bg-ok/10"
              >
                <Check size={28} className="text-ok" />
              </motion.span>
              <h3 className="mt-4 text-lg font-extrabold">
                {draft.name ? `Good to meet you, ${draft.name}.` : "Profile ready."}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
                {draft.conditions.length + draft.injuries.length > 0
                  ? `Fettle will factor in ${[
                      draft.conditions.length &&
                        `${draft.conditions.length} condition${draft.conditions.length > 1 ? "s" : ""}`,
                      draft.injuries.length &&
                        `${draft.injuries.length} injur${draft.injuries.length > 1 ? "ies" : "y"}`,
                    ]
                      .filter(Boolean)
                      .join(" and ")} when planning workouts, and show watch-outs where they matter.`
                  : "Clean bill of health — you'll still get daily food & supplement tips tuned to your goal."}
              </p>
              <p className="mt-3 text-[11.5px] text-muted2">
                Edit any of this later in the Health tab.
              </p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </Dialog>
  );
}
