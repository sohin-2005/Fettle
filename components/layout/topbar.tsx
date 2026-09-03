"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Cloud,
  CloudOff,
  Download,
  LogIn,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Timer,
  Trash2,
  UserRound,
} from "lucide-react";
import { PAGE_TITLES } from "./nav";
import { NotificationsBell } from "@/components/notifications/bell";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/badge";
import { Dropdown, MenuItem, MenuSeparator } from "@/components/ui/dropdown";
import { useToast } from "@/components/ui/toast";
import { useTheme } from "@/lib/state/theme";
import { useAuth } from "@/lib/state/auth";
import { useApp } from "@/lib/state/store";
import { BACKUP_FILENAME } from "@/lib/constants";
import { downloadFile } from "@/lib/utils";

export function Topbar({
  onOpenPalette,
  onOpenMobileNav,
  onRequestClear,
  onOpenTimer,
  onOpenAccount,
}: {
  onOpenPalette: () => void;
  onOpenMobileNav: () => void;
  onRequestClear: () => void;
  onOpenTimer: () => void;
  onOpenAccount: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolved, toggle } = useTheme();
  const { exportJson, syncState } = useApp();
  const { user } = useAuth();
  const { toast } = useToast();
  const title = PAGE_TITLES[pathname] ?? "Fettle";
  const initial = (user?.email ?? "S").charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-glass backdrop-blur-xl">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center gap-3 px-4 sm:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Open navigation menu"
          onClick={onOpenMobileNav}
        >
          <Menu size={18} />
        </Button>

        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-2 text-[13.5px]">
            <li className="hidden text-muted2 sm:block">
              <Link href="/" className="transition-colors hover:text-ink">
                Fettle
              </Link>
            </li>
            <li aria-hidden="true" className="hidden text-muted2 sm:block">
              /
            </li>
            <li className="truncate font-bold tracking-tight text-ink" aria-current="page">
              {title}
            </li>
          </ol>
        </nav>

        {/* search / palette trigger */}
        <button
          onClick={onOpenPalette}
          className="hidden h-9 w-[240px] items-center gap-2.5 rounded-xl border border-line bg-surface2 px-3 text-[13px] text-muted transition-all hover:border-line-strong hover:text-ink sm:flex"
          aria-label="Open command palette"
        >
          <Search size={14} />
          <span className="flex-1 text-left">Search or jump to…</span>
          <span className="flex gap-1">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="sm:hidden"
          aria-label="Open command palette"
          onClick={onOpenPalette}
        >
          <Search size={17} />
        </Button>

        {/* notifications */}
        <NotificationsBell />

        {/* rest timer */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenTimer}
          aria-label="Toggle rest timer"
          title="Rest timer (R)"
        >
          <Timer size={17} />
        </Button>

        {/* sync status */}
        {user && (
          <span
            aria-label={`Cloud sync: ${syncState}`}
            title={`Cloud sync: ${syncState}`}
            className="hidden sm:grid h-9 w-9 place-items-center"
          >
            {syncState === "syncing" ? (
              <RefreshCw size={15} className="animate-spin text-brand2" />
            ) : syncState === "error" ? (
              <CloudOff size={15} className="text-danger" />
            ) : (
              <Cloud size={15} className="text-ok" />
            )}
          </span>
        )}

        {/* theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={`Switch to ${resolved === "dark" ? "light" : "dark"} mode`}
          title="Toggle theme (T)"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={resolved}
              initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.22 }}
              className="grid place-items-center"
            >
              {resolved === "dark" ? <Moon size={17} /> : <Sun size={17} />}
            </motion.span>
          </AnimatePresence>
        </Button>

        {/* profile */}
        <Dropdown
          trigger={() => (
            <button
              aria-label="Account menu"
              className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#22d3ee] to-[#6366f1] text-[13px] font-extrabold text-white shadow-soft transition-transform hover:scale-105"
            >
              {initial}
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="px-3 py-2">
                <p className="max-w-[200px] truncate text-[13.5px] font-bold">
                  {user?.email ?? "Guest"}
                </p>
                <p className="text-[11.5px] text-muted">
                  {user ? "Synced account" : "Local workspace"}
                </p>
              </div>
              <MenuSeparator />
              <MenuItem
                icon={user ? <UserRound size={14} /> : <LogIn size={14} />}
                onClick={() => {
                  onOpenAccount();
                  close();
                }}
              >
                {user ? "Account & sync" : "Sign in"}
              </MenuItem>
              <MenuItem
                icon={<Download size={14} />}
                onClick={() => {
                  downloadFile(BACKUP_FILENAME, exportJson(), "application/json");
                  toast("Backup exported");
                  close();
                }}
              >
                Export backup
              </MenuItem>
              <MenuItem
                icon={<Settings size={14} />}
                onClick={() => {
                  router.push("/settings");
                  close();
                }}
              >
                Settings
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                danger
                icon={<Trash2 size={14} />}
                onClick={() => {
                  onRequestClear();
                  close();
                }}
              >
                Clear all data
              </MenuItem>
            </>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
