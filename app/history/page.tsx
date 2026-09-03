"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Database,
  FileSpreadsheet,
  History as HistoryIcon,
  Repeat,
  Search,
  Trash2,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Dropdown, MenuItem } from "@/components/ui/dropdown";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/lib/state/store";
import { MUSCLES, SPLITS, SPLIT_KEYS } from "@/lib/domain/muscles";
import { guessSplit } from "@/lib/domain/recovery";
import type { Session, SplitKey } from "@/lib/domain/types";
import { CSV_FILENAME } from "@/lib/constants";
import { cn, downloadFile, fmtDate, fmtTime, sessionsToCsv } from "@/lib/utils";

const PAGE_SIZE = 8;
const INTENSITY_ORDER = { light: 0, moderate: 1, intense: 2 } as const;

type SortKey = "date" | "intensity";

export default function HistoryPage() {
  const { sessions, hydrated, deleteSessions, openLog, loadDemo } = useApp();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [splitFilter, setSplitFilter] = useState<"all" | SplitKey>("all");
  const [intensityFilter, setIntensityFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);
  const [cols, setCols] = useState({ time: true, muscles: true, intensity: true });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = sessions.filter((s) => {
      if (splitFilter !== "all") {
        const hasSplit = s.muscles.some((m) => MUSCLES[m].split === splitFilter);
        if (!hasSplit) return false;
      }
      if (intensityFilter !== "all" && s.intensity !== intensityFilter) return false;
      if (q) {
        const hay = `${guessSplit(s.muscles)} ${s.muscles
          .map((m) => MUSCLES[m].name)
          .join(" ")} ${s.note ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sortKey === "date") return (a.ts - b.ts) * sortDir;
      return (INTENSITY_ORDER[a.intensity] - INTENSITY_ORDER[b.intensity]) * sortDir;
    });
    return list;
  }, [sessions, query, splitFilter, intensityFilter, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  // checkbox + date + split + actions, plus whichever optional columns are on
  const columnCount =
    4 + (cols.muscles ? 1 : 0) + (cols.intensity ? 1 : 0);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(key);
      setSortDir(-1);
    }
  };

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const togglePage = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPage) rows.forEach((r) => next.delete(r.id));
      else rows.forEach((r) => next.add(r.id));
      return next;
    });
  };

  const doDelete = (ids: string[]) => {
    deleteSessions(ids);
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    toast(`${ids.length} session${ids.length > 1 ? "s" : ""} deleted`, "info");
  };

  if (!hydrated) {
    return <Skeleton className="h-[520px] rounded-xl2" aria-busy="true" />;
  }

  if (!sessions.length) {
    return (
      <Card>
        <EmptyState
          icon={<HistoryIcon size={22} />}
          title="No training history yet"
          body="Every session you log builds your history, powers analytics and trains the split planner."
          action={
            <>
              <Button variant="primary" size="sm" onClick={() => openLog()}>
                <Zap size={14} /> Log a session
              </Button>
              <Button size="sm" onClick={loadDemo}>
                <Database size={14} /> Load demo data
              </Button>
            </>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
          <Search
            size={14}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted2"
          />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search sessions…"
            aria-label="Search sessions"
            className="pl-9"
          />
        </div>
        <Select
          value={splitFilter}
          onChange={(e) => {
            setSplitFilter(e.target.value as "all" | SplitKey);
            setPage(0);
          }}
          aria-label="Filter by split"
          className="w-auto"
        >
          <option value="all">All splits</option>
          {SPLIT_KEYS.map((s) => (
            <option key={s} value={s}>
              {SPLITS[s].name}
            </option>
          ))}
        </Select>
        <Select
          value={intensityFilter}
          onChange={(e) => {
            setIntensityFilter(e.target.value);
            setPage(0);
          }}
          aria-label="Filter by intensity"
          className="w-auto"
        >
          <option value="all">All intensities</option>
          <option value="light">Light</option>
          <option value="moderate">Moderate</option>
          <option value="intense">Intense</option>
        </Select>
        <div className="ml-auto flex items-center gap-2">
          <Dropdown
            trigger={() => (
              <Button variant="outline" size="sm" aria-label="Toggle columns">
                <Columns3 size={14} /> Columns
              </Button>
            )}
          >
            {Object.entries(cols).map(([k, v]) => (
              <MenuItem
                key={k}
                onClick={() => setCols((c) => ({ ...c, [k]: !v }))}
              >
                <span
                  className={cn(
                    "grid h-4 w-4 place-items-center rounded border text-[10px] font-bold",
                    v
                      ? "border-brand bg-brand text-white"
                      : "border-line-strong"
                  )}
                >
                  {v ? "✓" : ""}
                </span>
                <span className="capitalize">{k}</span>
              </MenuItem>
            ))}
          </Dropdown>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              downloadFile(CSV_FILENAME, sessionsToCsv(filtered), "text/csv");
              toast("CSV exported");
            }}
          >
            <FileSpreadsheet size={14} /> Export
          </Button>
        </div>
      </div>

      {/* bulk bar */}
      {selected.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-xl border border-brand/40 bg-brand/5 px-4 py-2.5"
        >
          <p className="flex-1 text-[13px] font-semibold">
            {selected.size} selected
          </p>
          <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmIds(Array.from(selected))}
          >
            <Trash2 size={13} /> Delete
          </Button>
        </motion.div>
      )}

      {/* table (md+) */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="sticky top-0 z-10 border-b border-line bg-surface2 text-[11px] uppercase tracking-[0.12em] text-muted">
                <th className="w-[44px] px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all on page"
                    checked={allOnPage}
                    onChange={togglePage}
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                </th>
                <th className="px-3 py-3">
                  <button
                    onClick={() => toggleSort("date")}
                    className="flex items-center gap-1.5 font-bold uppercase tracking-[0.12em] transition-colors hover:text-ink"
                  >
                    Date <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-3 py-3">Split</th>
                {cols.muscles && <th className="px-3 py-3">Muscles</th>}
                {cols.intensity && (
                  <th className="px-3 py-3">
                    <button
                      onClick={() => toggleSort("intensity")}
                      className="flex items-center gap-1.5 font-bold uppercase tracking-[0.12em] transition-colors hover:text-ink"
                    >
                      Intensity <ArrowUpDown size={12} />
                    </button>
                  </th>
                )}
                <th className="w-[96px] px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={columnCount}>
                    <EmptyState
                      icon={<Search size={20} />}
                      title="No matching sessions"
                      body="Try a different search term or clear the filters."
                      action={
                        <Button
                          size="sm"
                          onClick={() => {
                            setQuery("");
                            setSplitFilter("all");
                            setIntensityFilter("all");
                          }}
                        >
                          Clear filters
                        </Button>
                      }
                    />
                  </td>
                </tr>
              )}
              {rows.map((s) => (
                <SessionRow
                  key={s.id}
                  s={s}
                  cols={cols}
                  checked={selected.has(s.id)}
                  onCheck={() => toggleRow(s.id)}
                  onDelete={() => setConfirmIds([s.id])}
                  onRepeat={() => openLog(s.muscles)}
                />
              ))}
            </tbody>
          </table>
        </div>
        {/* pagination */}
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[12.5px] text-muted">
          <p>
            {filtered.length === 0
              ? "0 sessions"
              : `${safePage * PAGE_SIZE + 1}–${Math.min(
                  (safePage + 1) * PAGE_SIZE,
                  filtered.length
                )} of ${filtered.length}`}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous page"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft size={15} />
            </Button>
            <span className="font-mono text-xs">
              {safePage + 1} / {pageCount}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next page"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            >
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      </Card>

      {/* card list (mobile) */}
      <div className="space-y-2.5 md:hidden">
        {rows.map((s) => (
          <Card key={s.id} className="flex items-center gap-3 p-4">
            <input
              type="checkbox"
              aria-label="Select session"
              checked={selected.has(s.id)}
              onChange={() => toggleRow(s.id)}
              className="h-4 w-4 accent-[var(--brand)]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{guessSplit(s.muscles)}</p>
              <p className="truncate text-[11.5px] text-muted">
                {fmtDate(s.ts)} · {s.muscles.map((k) => MUSCLES[k].name).join(", ")}
              </p>
            </div>
            <Badge
              tone={
                s.intensity === "intense"
                  ? "danger"
                  : s.intensity === "moderate"
                  ? "warn"
                  : "ok"
              }
            >
              {s.intensity}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete session"
              onClick={() => setConfirmIds([s.id])}
            >
              <Trash2 size={14} className="text-muted" />
            </Button>
          </Card>
        ))}
        {rows.length === 0 && (
          <Card>
            <EmptyState
              icon={<Search size={20} />}
              title="No matching sessions"
              body="Try a different search term or clear the filters."
            />
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmIds !== null}
        onClose={() => setConfirmIds(null)}
        onConfirm={() => confirmIds && doDelete(confirmIds)}
        title={`Delete ${confirmIds?.length === 1 ? "session" : `${confirmIds?.length} sessions`}?`}
        body="Deleted sessions are removed from your recovery map, analytics and history. This cannot be undone."
      />
    </div>
  );
}

function SessionRow({
  s,
  cols,
  checked,
  onCheck,
  onDelete,
  onRepeat,
}: {
  s: Session;
  cols: { time: boolean; muscles: boolean; intensity: boolean };
  checked: boolean;
  onCheck: () => void;
  onDelete: () => void;
  onRepeat: () => void;
}) {
  return (
    <tr
      className={cn(
        "group border-b border-line transition-colors last:border-0 hover:bg-surface2",
        checked && "bg-brand/5"
      )}
    >
      <td className="px-4 py-3">
        <input
          type="checkbox"
          aria-label="Select session"
          checked={checked}
          onChange={onCheck}
          className="h-4 w-4 accent-[var(--brand)]"
        />
      </td>
      <td className="whitespace-nowrap px-3 py-3">
        <span className="font-mono text-[12.5px] text-brand2">{fmtDate(s.ts)}</span>
        {cols.time && (
          <span className="ml-2 font-mono text-[11px] text-muted2">
            {fmtTime(s.ts)}
          </span>
        )}
      </td>
      <td className="px-3 py-3 font-bold">{guessSplit(s.muscles)}</td>
      {cols.muscles && (
        <td className="max-w-[320px] px-3 py-3">
          <div className="flex flex-wrap gap-1">
            {s.muscles.map((k) => (
              <span
                key={k}
                className="rounded-md border border-line bg-surface2 px-1.5 py-0.5 text-[10.5px] font-medium text-muted"
              >
                {MUSCLES[k].name}
              </span>
            ))}
          </div>
          {s.note && (
            <p className="mt-1 truncate text-[11px] italic text-muted2">“{s.note}”</p>
          )}
        </td>
      )}
      {cols.intensity && (
        <td className="px-3 py-3">
          <Badge
            tone={
              s.intensity === "intense"
                ? "danger"
                : s.intensity === "moderate"
                ? "warn"
                : "ok"
            }
          >
            {s.intensity}
          </Badge>
        </td>
      )}
      <td className="px-3 py-3">
        <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Repeat this session"
            title="Repeat session"
            onClick={onRepeat}
          >
            <Repeat size={14} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete session"
            title="Delete session"
            onClick={onDelete}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </td>
    </tr>
  );
}
