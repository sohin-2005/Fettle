"use client";

import { useState } from "react";
import {
  Cloud,
  CloudOff,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Field } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/lib/state/auth";
import { useApp } from "@/lib/state/store";
import { cn } from "@/lib/utils";

export function AccountDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, configured, signInEmail, signOut } = useAuth();
  const { syncState, sessions } = useApp();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setSending(true);
    const res = await signInEmail(trimmed);
    setSending(false);
    if (res.ok) {
      setSent(true);
      toast(res.message, "info");
    } else {
      setError(res.message);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={user ? "Account" : "Sign in"}
      description={
        user
          ? "Your training data syncs to your Fettle account."
          : "Sync your recovery map across devices."
      }
    >
      {!configured ? (
        <div className="space-y-3 text-[13.5px] leading-relaxed text-muted">
          <p className="flex items-center gap-2 rounded-xl border border-line bg-surface2 px-3.5 py-2.5 font-medium">
            <CloudOff size={15} className="flex-none text-muted2" />
            Cloud sync isn&apos;t connected yet — Fettle is running local-only.
          </p>
          <p>To enable sign-in:</p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Create a free project at supabase.com</li>
            <li>
              Run <code className="rounded bg-surface2 px-1.5 py-0.5 font-mono text-xs">supabase/schema.sql</code> in
              the SQL editor
            </li>
            <li>
              Copy <code className="rounded bg-surface2 px-1.5 py-0.5 font-mono text-xs">.env.local.example</code> to{" "}
              <code className="rounded bg-surface2 px-1.5 py-0.5 font-mono text-xs">.env.local</code> and paste your
              project URL + anon key
            </li>
            <li>Restart the dev server</li>
          </ol>
          <p className="flex items-center gap-1.5 text-xs text-muted2">
            <ShieldCheck size={13} /> Until then, everything stays on this device.
          </p>
        </div>
      ) : user ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3.5 rounded-xl border border-line bg-surface2 p-4">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-gradient-to-br from-[#22d3ee] to-[#6366f1] text-base font-extrabold text-white">
              {(user.email ?? "?").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user.email}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                {syncState === "syncing" ? (
                  <>
                    <RefreshCw size={12} className="animate-spin" /> Syncing…
                  </>
                ) : syncState === "error" ? (
                  <span className="text-danger">Sync error — will retry</span>
                ) : (
                  <>
                    <Cloud size={12} className="text-ok" /> {sessions.length} sessions
                    synced
                  </>
                )}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={async () => {
              await signOut();
              toast("Signed out — data stays on this device", "info");
              onClose();
            }}
          >
            <LogOut size={15} /> Sign out
          </Button>
        </div>
      ) : sent ? (
        <div className="py-4 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-ok/25 bg-ok/10">
            <Mail size={20} className="text-ok" />
          </span>
          <p className="mt-3 text-[15px] font-bold">Check your inbox</p>
          <p className="mx-auto mt-1 max-w-[300px] text-[13px] leading-relaxed text-muted">
            We sent a magic link to <b className="text-ink">{email.trim()}</b>. Open
            it on this device to finish signing in.
          </p>
          <Button variant="ghost" size="sm" className="mt-4" onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand/5 px-3.5 py-2.5 text-[12.5px] font-medium text-brand">
            <Sparkles size={14} className="flex-none" />
            No passwords — we email you a one-tap magic link.
          </p>
          <Field label="Email" error={error ?? undefined}>
            <Input
              type="email"
              placeholder="you@example.com"
              value={email}
              autoComplete="email"
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              className={cn(error && "border-danger/60")}
            />
          </Field>
          <Button
            variant="primary"
            className="w-full"
            disabled={sending}
            onClick={submit}
          >
            {sending ? (
              <>
                <RefreshCw size={15} className="animate-spin" /> Sending…
              </>
            ) : (
              <>
                <Mail size={15} /> Send magic link
              </>
            )}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted2">
            <ShieldCheck size={12} /> Your local sessions merge into your account on
            first sign-in.
          </p>
        </div>
      )}
    </Dialog>
  );
}
