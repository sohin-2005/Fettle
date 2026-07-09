# Fettle

*fettle (n., old English) — condition, shape. "In fine fettle."*

Recovery-aware workout split planner. Log which muscle groups you trained, watch an interactive SVG body map color-code every muscle's recovery (fatigued → recovering → almost ready → ready), and get told exactly what to train today — plus an auto-planned week simulated from your own recovery curves.

Local-first by default; optional cloud sync with your own free Supabase project.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Production: `npm run build && npm start`.

## Enable sign-in & cloud sync (optional)

1. Create a free project at [supabase.com](https://supabase.com)
2. In the dashboard, open **SQL Editor** and run the contents of [`supabase/schema.sql`](supabase/schema.sql)
3. Make sure the **Email** auth provider is enabled (magic links are on by default)
4. Copy `.env.local.example` → `.env.local` and paste your **Project URL** and **anon public key** (Project Settings → API)
5. Restart the dev server, then hit the avatar → **Sign in**

Sign-in is passwordless (email magic link). On first sign-in your local sessions merge into your account; afterwards every log/delete/setting change syncs automatically. Signed out, everything keeps working locally.

## Stack

Next.js 14 (App Router) · TypeScript (strict) · Tailwind CSS · Framer Motion · Lucide icons · Supabase (auth + Postgres with RLS). The design system is hand-built (`components/ui/*`) on CSS design tokens.

## Features

- **Interactive body map** — front + back SVG, 13 muscle groups, live color interpolation, hover tooltips, keyboard-accessible.
- **Recovery engine** — per-muscle recovery windows (customizable) scaled by session intensity.
- **Smart split planner** — scores Push/Pull/Legs by readiness, suggests today's focus or a rest day.
- **Auto-planned week** — simulates your recovery forward 7 days and drafts a training week.
- **Recovery forecast** — exact "ready at" times for every fatigued muscle.
- **Rest timer** — floating timer with presets, +30s, pause, and an end-of-rest chime (press `R`).
- **Coach insights** — neglected muscles, push/pull imbalance, volume trends, streaks, blind spots.
- **Cloud sync** — magic-link sign-in, merge-on-login, row-level security; your Supabase, your data.
- **History** — search, filters, sorting, pagination, bulk delete, column visibility, repeat-session, CSV export.
- **Analytics** — 30-day volume, split donut, 8-week trend, 16-week heatmap.
- **Delight** — confetti on log, streak flame flicker, animated gradient branding, animated counters, skeletons, spring dialogs.
- **Themes** — tuned light + dark, system-aware, persisted, animated switch, zero-flash load.
- **Command palette** — ⌘K for everything.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| ⌘/Ctrl K | Command palette |
| L | Log workout |
| R | Rest timer |
| T | Toggle theme |
| G then D / B / H / A / S | Go to Dashboard / Body Map / History / Analytics / Settings |

## Structure

```
app/            pages (App Router) + global tokens
components/
  ui/           design system primitives
  layout/       shell, sidebar, topbar, command palette
  auth/         account / sign-in dialog
  body/         SVG body map
  charts/       animated charts
  dashboard/    KPIs, focus card, planner, forecast, insights
  log/          log-workout dialog
  timer/        floating rest timer
  fx/           confetti
lib/            types, muscle data, recovery engine, store (+cloud sync), auth, supabase, utils
supabase/       schema.sql (tables + RLS policies)
```
