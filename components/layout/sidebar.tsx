"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronsLeft, Flame, Zap } from "lucide-react";
import { NAV_ITEMS, NAV_SECTIONS } from "./nav";
import { FettleMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/badge";
import { useApp } from "@/lib/state/store";
import { currentStreak } from "@/lib/domain/recovery";
import { APP_VERSION } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Logo({ small }: { small?: boolean }) {
  return (
    <span className="group flex items-center gap-3">
      <FettleMark className="h-10 w-10 flex-none -rotate-3 border border-line shadow-soft transition-transform duration-300 group-hover:rotate-0 group-hover:scale-105" />
      {!small && (
        <span className="flex flex-col leading-none">
          <span className="text-[18px] font-extrabold tracking-[0.22em]">
            FET<span className="gradient-text-animated">TLE</span>
          </span>
          <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-muted2">
            train what&apos;s ready
          </span>
        </span>
      )}
    </span>
  );
}

export function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { openLog, sessions, now } = useApp();
  const streak = currentStreak(sessions, now);

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center px-5 pb-6 pt-6", collapsed && "justify-center px-3")}>
        <Link href="/" aria-label="Fettle home" onClick={onNavigate}>
          <Logo small={collapsed} />
        </Link>
      </div>

      <nav aria-label="Main navigation" className={cn("flex-1 px-3", collapsed && "px-2")}>
        {NAV_SECTIONS.map((section) => (
          <div key={section} className="mb-2">
            {!collapsed && (
              <p className="px-3 pb-1 pt-3 text-[9.5px] font-bold uppercase tracking-[0.22em] text-muted2">
                {section}
              </p>
            )}
            <div className="space-y-1">
              {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors",
                      collapsed && "justify-center px-0",
                      active ? "text-ink" : "text-muted hover:bg-surface2 hover:text-ink"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-xl border border-line-strong bg-surface2 shadow-soft"
                        transition={{ type: "spring", stiffness: 480, damping: 38 }}
                      />
                    )}
                    {active && (
                      <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-[#22d3ee] to-[#6366f1]" />
                    )}
                    <Icon
                      size={17}
                      className={cn("relative z-10 flex-none", active && "text-brand")}
                    />
                    {!collapsed && (
                      <>
                        <span className="relative z-10 flex-1">{item.label}</span>
                        <span className="relative z-10 hidden gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 lg:flex">
                          {item.shortcut.split(" ").map((k) => (
                            <Kbd key={k}>{k}</Kbd>
                          ))}
                        </span>
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={cn("space-y-3 px-4 pb-5", collapsed && "px-2")}>
        {!collapsed && streak > 0 && (
          <div className="flex items-center gap-2.5 rounded-xl border border-warn/25 bg-warn/5 px-3.5 py-2.5">
            <Flame size={16} className="flame flex-none text-warn" />
            <p className="text-[11.5px] font-semibold leading-tight text-ink">
              {streak}-day streak
              <span className="block text-[10px] font-medium text-muted">
                don&apos;t break it now
              </span>
            </p>
          </div>
        )}
        <Button
          variant="primary"
          className={cn("w-full", collapsed && "px-0")}
          onClick={() => {
            openLog();
            onNavigate?.();
          }}
          title="Log session (L)"
        >
          <Zap size={15} />
          {!collapsed && "Log session"}
        </Button>
        {!collapsed && (
          <p className="text-center text-[10.5px] font-medium italic text-muted2">
            v{APP_VERSION} — made with chalk &amp; coffee
          </p>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-surface transition-[width] duration-300 md:block",
        collapsed ? "w-[72px]" : "w-[248px]"
      )}
    >
      <SidebarContent collapsed={collapsed} />
      <button
        onClick={onToggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute -right-3 top-[70px] grid h-6 w-6 place-items-center rounded-full border border-line-strong bg-surface text-muted shadow-soft transition-transform hover:scale-110 hover:text-ink"
      >
        <ChevronsLeft
          size={13}
          className={cn("transition-transform duration-300", collapsed && "rotate-180")}
        />
      </button>
    </aside>
  );
}
