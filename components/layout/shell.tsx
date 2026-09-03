"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Sidebar, SidebarContent } from "./sidebar";
import { Topbar } from "./topbar";
import { CommandPalette } from "./command-palette";
import { LogWorkoutDialog } from "@/components/log/log-dialog";
import { RestTimer } from "@/components/timer/rest-timer";
import { AccountDialog } from "@/components/auth/account-dialog";
import { OnboardingWizard } from "@/components/onboarding/onboarding";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useTheme } from "@/lib/state/theme";
import { useAuth } from "@/lib/state/auth";
import { useApp } from "@/lib/state/store";
import { cn } from "@/lib/utils";

const NAV_SHORTCUTS: Record<string, string> = {
  d: "/",
  b: "/body-map",
  h: "/history",
  a: "/analytics",
  y: "/health",
  s: "/settings",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggle } = useTheme();
  const { user, ready } = useAuth();
  const { openLog, clearAll, hydrated, sessions, health, setOnboardOpen } =
    useApp();
  const { toast } = useToast();
  const isBarePage = pathname === "/login" || pathname === "/welcome";
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const gPressed = useRef<number>(0);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("fettle.sidebar") === "1");
    } catch {}
  }, []);

  /* first-time visitors land on the marketing page */
  useEffect(() => {
    if (!hydrated || pathname !== "/") return;
    try {
      if (!sessions.length && !localStorage.getItem("fettle.visited")) {
        router.replace("/welcome");
      }
    } catch {}
  }, [hydrated, pathname, sessions.length, router]);

  /* open onboarding when pending (after landing CTA / first sign-in) */
  useEffect(() => {
    if (!hydrated || !ready || isBarePage || health.completed) return;
    try {
      const pending = localStorage.getItem("fettle.onboard.pending");
      const skipped = localStorage.getItem("fettle.onboard.skip");
      if (pending || (user && !skipped)) {
        localStorage.removeItem("fettle.onboard.pending");
        setOnboardOpen(true);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, ready, user, isBarePage, health.completed]);

  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem("fettle.sidebar", c ? "0" : "1");
      } catch {}
      return !c;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable;
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const path = window.location.pathname;
      if (path === "/login" || path === "/welcome") return;

      const key = e.key.toLowerCase();
      const now = Date.now();

      if (gPressed.current && now - gPressed.current < 900 && NAV_SHORTCUTS[key]) {
        e.preventDefault();
        router.push(NAV_SHORTCUTS[key]);
        gPressed.current = 0;
        return;
      }
      gPressed.current = 0;

      if (key === "g") {
        gPressed.current = now;
      } else if (key === "l") {
        e.preventDefault();
        openLog();
      } else if (key === "t") {
        e.preventDefault();
        toggle();
      } else if (key === "r") {
        e.preventDefault();
        setTimerOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, openLog, toggle]);

  // login + landing pages render bare (no sidebar/topbar chrome)
  if (isBarePage) {
    return <main id="main">{children}</main>;
  }

  return (
    <div className="min-h-screen">
      <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />

      {/* mobile drawer */}
      <AnimatePresence>
        {mobileNav && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNav(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="absolute inset-y-0 left-0 w-[270px] border-r border-line bg-surface shadow-lift"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                className="absolute right-3 top-4 z-10"
                onClick={() => setMobileNav(false)}
              >
                <X size={17} />
              </Button>
              <SidebarContent collapsed={false} onNavigate={() => setMobileNav(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          "transition-[padding] duration-300",
          collapsed ? "md:pl-[72px]" : "md:pl-[248px]"
        )}
      >
        <Topbar
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenMobileNav={() => setMobileNav(true)}
          onRequestClear={() => setConfirmClear(true)}
          onOpenTimer={() => setTimerOpen((o) => !o)}
          onOpenAccount={() => (user ? setAccountOpen(true) : router.push("/login"))}
        />
        <main id="main" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onStartTimer={() => setTimerOpen(true)}
        onOpenAccount={() => (user ? setAccountOpen(true) : router.push("/login"))}
      />
      <LogWorkoutDialog />
      <RestTimer open={timerOpen} onClose={() => setTimerOpen(false)} />
      <AccountDialog open={accountOpen} onClose={() => setAccountOpen(false)} />
      <OnboardingWizard />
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
