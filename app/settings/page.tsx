"use client";

import { useRef, useState } from "react";
import {
  Database,
  Download,
  FileSpreadsheet,
  Keyboard,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sun,
  Timer,
  Trash2,
  Upload,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, Kbd, Skeleton } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useTheme, type ThemePref } from "@/components/theme";
import { useApp } from "@/lib/store";
import { MUSCLES, MUSCLE_KEYS, SPLITS } from "@/lib/muscles";
import { clamp, downloadFile, sessionsToCsv } from "@/lib/utils";

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["⌘", "K"], label: "Command palette" },
  { keys: ["L"], label: "Log workout" },
  { keys: ["R"], label: "Rest timer" },
  { keys: ["T"], label: "Toggle theme" },
  { keys: ["G", "D"], label: "Go to Dashboard" },
  { keys: ["G", "B"], label: "Go to Body Map" },
  { keys: ["G", "H"], label: "Go to History" },
  { keys: ["G", "A"], label: "Go to Analytics" },
  { keys: ["G", "Y"], label: "Go to Health" },
  { keys: ["G", "S"], label: "Go to Settings" },
];

export default function SettingsPage() {
  const {
    hydrated,
    settings,
    setRecoveryHours,
    sessions,
    exportJson,
    importJson,
    clearAll,
  } = useApp();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!hydrated) {
    return (
      <div className="grid gap-5 lg:grid-cols-2" aria-busy="true">
        <Skeleton className="h-[300px] rounded-xl2" />
        <Skeleton className="h-[300px] rounded-xl2" />
      </div>
    );
  }

  const overriddenCount = Object.keys(settings.recoveryOverrides).length;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        {/* appearance */}
        <Card>
          <CardHeader icon={<Palette size={13} />} title="Appearance" />
          <CardBody>
            <p className="mb-3 text-[13px] text-muted">
              Choose a theme, or follow your operating system.
            </p>
            <Segmented<ThemePref>
              label="Theme"
              value={theme}
              onChange={setTheme}
              options={[
                { value: "light", label: (<><Sun size={14} /> Light</>) },
                { value: "dark", label: (<><Moon size={14} /> Dark</>) },
                { value: "system", label: (<><Monitor size={14} /> System</>) },
              ]}
            />
          </CardBody>
        </Card>

        {/* recovery windows */}
        <Card>
          <CardHeader
            icon={<Timer size={13} />}
            title="Recovery windows"
            action={
              overriddenCount > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    MUSCLE_KEYS.forEach((k) => setRecoveryHours(k, null));
                    toast("Recovery windows restored to defaults", "info");
                  }}
                >
                  <RotateCcw size={13} /> Restore defaults
                </Button>
              ) : undefined
            }
          />
          <CardBody>
            <p className="mb-4 text-[13px] leading-relaxed text-muted">
              Hours each muscle needs to fully recover after a moderate session.
              Light sessions recover 25% faster, intense ones 25% slower.
            </p>
            <ul className="space-y-2">
              {MUSCLE_KEYS.map((k) => {
                const override = settings.recoveryOverrides[k];
                const value = override ?? MUSCLES[k].hours;
                return (
                  <li
                    key={k}
                    className="flex items-center gap-3 rounded-xl border border-line bg-surface2 px-3.5 py-2"
                  >
                    <span className="flex-1 text-[13.5px] font-semibold">
                      {MUSCLES[k].name}
                    </span>
                    <Badge tone="brand">{SPLITS[MUSCLES[k].split].name}</Badge>
                    <Input
                      type="number"
                      min={12}
                      max={120}
                      step={6}
                      value={value}
                      aria-label={`${MUSCLES[k].name} recovery hours`}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isNaN(v)) return;
                        const c = clamp(v, 12, 120);
                        setRecoveryHours(k, c === MUSCLES[k].hours ? null : c);
                      }}
                      className="h-8 w-[76px] text-center font-mono text-xs"
                    />
                    <span className="w-4 text-[11px] text-muted2">h</span>
                    {override !== undefined && (
                      <button
                        aria-label={`Reset ${MUSCLES[k].name} to default`}
                        title="Reset to default"
                        onClick={() => setRecoveryHours(k, null)}
                        className="text-muted2 transition-colors hover:text-ink"
                      >
                        <RotateCcw size={13} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
      </div>

      <div className="space-y-5">
        {/* data */}
        <Card>
          <CardHeader icon={<Database size={13} />} title="Data" />
          <CardBody className="space-y-3">
            <p className="flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/5 px-3.5 py-2.5 text-[12.5px] font-medium text-ok">
              <ShieldCheck size={14} className="flex-none" />
              Local-first: {sessions.length} sessions stored on this device only.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button
                size="sm"
                onClick={() => {
                  downloadFile("pulse-backup.json", exportJson(), "application/json");
                  toast("Backup exported");
                }}
              >
                <Download size={14} /> Export backup
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  downloadFile("pulse-history.csv", sessionsToCsv(sessions), "text/csv");
                  toast("CSV exported");
                }}
              >
                <FileSpreadsheet size={14} /> Export CSV
              </Button>
              <Button size="sm" onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> Import backup
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Import backup file"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  const res = importJson(text);
                  toast(res.message, res.ok ? "success" : "error");
                  e.target.value = "";
                }}
              />
            </div>
            <div className="rounded-xl border border-danger/25 bg-danger/5 p-4">
              <p className="text-[13px] font-bold text-danger">Danger zone</p>
              <p className="mt-1 text-[12.5px] text-muted">
                Permanently delete all sessions and custom settings from this
                device.
              </p>
              <Button
                variant="danger"
                size="sm"
                className="mt-3"
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 size={13} /> Clear all data
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* shortcuts */}
        <Card>
          <CardHeader icon={<Keyboard size={13} />} title="Keyboard shortcuts" />
          <CardBody>
            <ul className="divide-y divide-[var(--border)]">
              {SHORTCUTS.map((s) => (
                <li
                  key={s.label}
                  className="flex items-center justify-between py-2.5 text-[13.5px]"
                >
                  <span className="text-muted">{s.label}</span>
                  <span className="flex gap-1">
                    {s.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        {/* about */}
        <Card>
          <CardBody className="pt-5 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted2">
              FETTLE v1.1
            </p>
            <p className="mt-1.5 text-[12.5px] text-muted">
              Train what&apos;s ready · local-first, with optional cloud sync via
              your own Supabase.
            </p>
          </CardBody>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clearAll();
          toast("All data cleared", "info");
        }}
        title="Clear all data?"
        body="This permanently deletes every logged session and your custom recovery settings from this device. This cannot be undone."
        confirmLabel="Clear everything"
      />
    </div>
  );
}
