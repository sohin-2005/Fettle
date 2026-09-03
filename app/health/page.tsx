"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Apple,
  Camera,
  HeartPulse,
  Pencil,
  Pill,
  Stethoscope,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/lib/state/store";
import {
  bmi,
  cautionsFor,
  CONDITIONS,
  EXPERIENCE,
  GOALS,
  INJURY_AREAS,
  proteinTarget,
  recommendationsFor,
} from "@/lib/domain/health";
import {
  addPhoto,
  deletePhoto,
  listPhotos,
  type ProgressPhoto,
} from "@/lib/photos";
import { cn, fmtDate } from "@/lib/utils";

/** Progress photos live in IndexedDB; cap them so one huge upload can't
 *  blow the browser's storage quota for the whole origin. */
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export default function HealthPage() {
  const { hydrated, health, setOnboardOpen } = useApp();

  if (!hydrated) {
    return (
      <div className="grid gap-5 lg:grid-cols-2" aria-busy="true">
        <Skeleton className="h-[420px] rounded-xl2" />
        <Skeleton className="h-[420px] rounded-xl2" />
      </div>
    );
  }

  if (!health.completed) {
    return (
      <Card>
        <EmptyState
          icon={<HeartPulse size={22} />}
          title="No health profile yet"
          body="Tell Fettle about your body, conditions and past injuries — every workout suggestion and nutrition tip gets personalized around them."
          action={
            <Button variant="primary" size="sm" onClick={() => setOnboardOpen(true)}>
              <UserRound size={14} /> Set up my profile
            </Button>
          }
        />
      </Card>
    );
  }

  const b = bmi(health);
  const protein = proteinTarget(health);
  const cautions = cautionsFor(health);
  const recs = recommendationsFor(health);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        {/* profile */}
        <Card>
          <CardHeader
            icon={<UserRound size={13} />}
            title="Your profile"
            action={
              <Button variant="ghost" size="sm" onClick={() => setOnboardOpen(true)}>
                <Pencil size={13} /> Edit
              </Button>
            }
          />
          <CardBody>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Name", health.name || "—"],
                ["Age", health.age ? `${health.age}` : "—"],
                ["Height", health.heightCm ? `${health.heightCm} cm` : "—"],
                ["Weight", health.weightKg ? `${health.weightKg} kg` : "—"],
                ["BMI", b ? b.toFixed(1) : "—"],
                [
                  "Experience",
                  EXPERIENCE.find((e) => e.id === health.experience)?.label ?? "—",
                ],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-surface2 p-3">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted">{k}</p>
                  <p className="mt-0.5 truncate text-[14px] font-bold">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="brand">
                Goal: {GOALS.find((g) => g.id === health.goal)?.label ?? "Stay fit"}
              </Badge>
              {protein && (
                <Badge tone="cyan">
                  Protein target: {protein[0]}–{protein[1]} g/day
                </Badge>
              )}
            </div>
          </CardBody>
        </Card>

        {/* medical records */}
        <Card>
          <CardHeader icon={<Stethoscope size={13} />} title="Medical records" />
          <CardBody className="space-y-4">
            <div>
              <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-muted">
                Conditions
              </p>
              {health.conditions.length === 0 && !health.conditionsNote ? (
                <p className="text-[13px] text-muted">None recorded.</p>
              ) : (
                <div className="space-y-2">
                  {health.conditions.map((id) => {
                    const c = CONDITIONS.find((x) => x.id === id);
                    if (!c) return null;
                    return (
                      <div key={id} className="rounded-xl border border-warn/25 bg-warn/5 p-3.5">
                        <p className="text-[13.5px] font-bold">{c.name}</p>
                        {c.trainingAdvice && (
                          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                            {c.trainingAdvice}
                          </p>
                        )}
                      </div>
                    );
                  })}
                  {health.conditionsNote && (
                    <p className="text-[12.5px] italic text-muted">
                      Note: “{health.conditionsNote}”
                    </p>
                  )}
                </div>
              )}
            </div>
            <div>
              <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-muted">
                Injuries
              </p>
              {health.injuries.length === 0 && !health.injuriesNote ? (
                <p className="text-[13px] text-muted">None recorded.</p>
              ) : (
                <div className="space-y-2">
                  {health.injuries.map((id) => {
                    const inj = INJURY_AREAS.find((x) => x.id === id);
                    if (!inj) return null;
                    return (
                      <div key={id} className="rounded-xl border border-danger/25 bg-danger/5 p-3.5">
                        <p className="text-[13.5px] font-bold">{inj.name}</p>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{inj.advice}</p>
                      </div>
                    );
                  })}
                  {health.injuriesNote && (
                    <p className="text-[12.5px] italic text-muted">
                      Note: “{health.injuriesNote}”
                    </p>
                  )}
                </div>
              )}
            </div>
            {cautions.length > 0 && (
              <p className="flex items-start gap-2 rounded-xl border border-line bg-surface2 p-3.5 text-[12px] leading-relaxed text-muted">
                <AlertTriangle size={14} className="mt-0.5 flex-none text-warn" />
                These watch-outs surface automatically on your dashboard, body
                map and daily notifications. This is guidance, not medical
                advice — talk to a professional about anything serious.
              </p>
            )}
          </CardBody>
        </Card>

        {/* nutrition */}
        <Card>
          <CardHeader icon={<Apple size={13} />} title="Recovery foods for you" />
          <CardBody className="space-y-2">
            {recs.foods.slice(0, 8).map((f, i) => (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-start gap-3 rounded-xl border border-line bg-surface2 p-3.5"
              >
                <Badge tone={f.category === "protein" ? "brand" : f.category === "carb" ? "warn" : "ok"} className="mt-0.5 flex-none">
                  {f.category}
                </Badge>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold">
                    {f.name}
                    <span className="ml-2 text-[11px] font-medium text-muted2">{f.timing}</span>
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{f.benefit}</p>
                </div>
              </motion.div>
            ))}
          </CardBody>
        </Card>

        {/* supplements */}
        <Card>
          <CardHeader icon={<Pill size={13} />} title="Supplement shelf" />
          <CardBody className="space-y-2">
            {recs.supplements.map((s, i) => (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={cn(
                  "rounded-xl border p-3.5",
                  s.blocked ? "border-danger/30 bg-danger/5 opacity-80" : "border-line bg-surface2"
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13.5px] font-bold">{s.name}</p>
                  <span className="font-mono text-[11px] text-brand2">{s.dose}</span>
                </div>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                  {s.benefit} <span className="text-muted2">· {s.timing}</span>
                </p>
                {s.blocked ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-danger">
                    <AlertTriangle size={12} /> {s.blocked}
                  </p>
                ) : s.caution ? (
                  <p className="mt-1.5 text-[11.5px] text-warn">⚠ {s.caution}</p>
                ) : null}
              </motion.div>
            ))}
            <p className="pt-1 text-center text-[10.5px] text-muted2">
              Evidence-based general guidance (ISSN / clinical sources) — not a
              prescription.
            </p>
          </CardBody>
        </Card>
      </div>

      {/* right column: progress photos */}
      <div className="space-y-5">
        <ProgressPhotos />
      </div>
    </div>
  );
}

/* ============================================================
   Progress photos — IndexedDB + before/after compare slider
   ============================================================ */

function ProgressPhotos() {
  const { toast } = useToast();
  const [photos, setPhotos] = useState<ProgressPhoto[] | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /** Blob URLs handed out by listPhotos(). They are held by the browser until
   *  explicitly revoked, so every refresh (and unmount) must release the
   *  previous batch or the tab leaks the full-size image for each photo. */
  const urlsRef = useRef<string[]>([]);

  const refresh = useCallback(async () => {
    let next: ProgressPhoto[];
    try {
      next = await listPhotos();
    } catch {
      next = [];
    }
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = next.map((p) => p.url);
    setPhotos(next);
  }, []);

  useEffect(() => {
    refresh();
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    };
  }, [refresh]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    let added = 0;
    let rejected = false;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) {
        rejected = true;
        continue;
      }
      if (f.size > MAX_PHOTO_BYTES) {
        toast("Image too large (max 8 MB)", "error");
        rejected = true;
        continue;
      }
      try {
        await addPhoto(f);
        added++;
      } catch {
        toast("Couldn't save that photo", "error");
        rejected = true;
      }
    }
    if (added) {
      await refresh();
      toast(
        added === 1 ? "Photo added to your timeline" : `${added} photos added`
      );
    } else if (!rejected) {
      toast("No images to add", "error");
    }
  };

  const first = photos?.[0];
  const last = photos && photos.length > 1 ? photos[photos.length - 1] : null;
  const daysBetween =
    first && last ? Math.round((last.ts - first.ts) / 864e5) : 0;

  return (
    <>
      <Card>
        <CardHeader
          icon={<Camera size={13} />}
          title="Progress photos"
          action={
            <Button variant="primary" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload size={13} /> Add photo
            </Button>
          }
        />
        <CardBody>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            aria-label="Upload progress photos"
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = "";
            }}
          />
          {photos === null ? (
            <Skeleton className="h-[300px] rounded-xl" />
          ) : photos.length === 0 ? (
            <EmptyState
              icon={<Camera size={20} />}
              title="Start your timeline"
              body="Same pose, same light, once a week. In 8 weeks the compare slider will say what the scale can't. Photos stay on this device — never uploaded."
              action={
                <Button size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload size={13} /> Upload first photo
                </Button>
              }
            />
          ) : (
            <>
              {/* before / after compare */}
              {first && last ? (
                <div>
                  <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
                    <span>Day 1</span>
                    <span className="text-brand2">{daysBetween} days apart — drag to compare</span>
                    <span>Latest</span>
                  </div>
                  <CompareSlider before={first} after={last} />
                </div>
              ) : (
                <p className="rounded-xl border border-line bg-surface2 p-3.5 text-center text-[12.5px] text-muted">
                  Add a second photo to unlock the before / after slider.
                </p>
              )}

              {/* timeline */}
              <p className="mb-2 mt-5 text-[11px] font-bold uppercase tracking-wider text-muted">
                Timeline · {photos.length} photo{photos.length > 1 ? "s" : ""}
              </p>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {photos.map((p, i) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.04 }}
                    className="group relative overflow-hidden rounded-xl border border-line"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.url}
                      alt={`Progress photo from ${fmtDate(p.ts)}`}
                      className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-5 font-mono text-[10px] text-white">
                      {fmtDate(p.ts)}
                    </span>
                    <button
                      aria-label="Delete photo"
                      onClick={() => setConfirmId(p.id)}
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-md bg-black/50 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100"
                    >
                      <Trash2 size={12} />
                    </button>
                  </motion.div>
                ))}
              </div>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-muted2">
                <Activity size={11} /> Stored privately in this browser
                (IndexedDB) — never uploaded anywhere.
              </p>
            </>
          )}
        </CardBody>
      </Card>

      <ConfirmDialog
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        onConfirm={async () => {
          if (confirmId !== null) {
            await deletePhoto(confirmId);
            await refresh();
            toast("Photo deleted", "info");
          }
        }}
        title="Delete this photo?"
        body="It will be permanently removed from your progress timeline."
      />
    </>
  );
}

function CompareSlider({
  before,
  after,
}: {
  before: ProgressPhoto;
  after: ProgressPhoto;
}) {
  const [v, setV] = useState(50);
  return (
    <div className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-2xl border border-line bg-surface2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={before.url} alt="Before" className="absolute inset-0 h-full w-full object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={after.url}
        alt="After"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ clipPath: `inset(0 0 0 ${v}%)` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(0,0,0,.5)]"
        style={{ left: `${v}%` }}
      >
        <span className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-black/40 text-[10px] font-bold text-white backdrop-blur">
          ⇔
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={v}
        aria-label="Compare before and after photos"
        onChange={(e) => setV(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
