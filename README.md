# Fettle

> *fettle* (n., old English) — condition, shape. *"In fine fettle."*

**Recovery-aware workout split planner.** Log which muscle groups you trained; watch an
interactive SVG body map colour-code every muscle's recovery in real time (fatigued →
recovering → almost ready → ready); get told exactly what to train today — filtered
through your own injuries and medical conditions.

Local-first by default. Optional cloud sync with your own free Supabase project.

<!-- Add a screenshot here once you have one: ![Fettle dashboard](docs/screenshot.png) -->

---

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. That's it — no account, no config, no backend required.
Hit **Load demo week** on the dashboard to populate it with sample data.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (next/core-web-vitals) |
| `npm run typecheck` | `tsc --noEmit`, strict mode |

Requires Node 18.17+.

---

## Optional: sign-in & cloud sync

Fettle runs fully offline. To sync across devices, bring your own Supabase project:

1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor** → run [`supabase/schema.sql`](supabase/schema.sql), then
   [`supabase/migration-02-health.sql`](supabase/migration-02-health.sql).
   Both scripts are idempotent — safe to re-run.
3. Enable the **Email** auth provider (magic links are on by default).
4. `cp .env.local.example .env.local` and paste your **Project URL** + **anon public key**
   (Project Settings → API).
5. Restart the dev server, then use the avatar menu → **Sign in**.

Sign-in is email + password *or* a passwordless magic link. On first sign-in your local
sessions **merge** into your account rather than overwriting it; after that every
log / delete / setting change syncs automatically. Sign out and everything keeps working
locally.

> **On the anon key:** it is a *publishable* key and ships in the browser bundle by design.
> Every table has Row Level Security scoped to `auth.uid()`, so a user can only ever read
> and write their own rows. Never put the `service_role` key in `.env.local`.

---

## Architecture

```
app/                    routes (Next.js App Router) + design tokens in globals.css
  page.tsx              dashboard          welcome/    marketing landing
  body-map/             interactive map    login/      auth
  history/  analytics/  health/  settings/

components/             presentation only — no business logic
  ui/                   design-system primitives (Button, Card, Dialog, Toast…)
  layout/               shell, sidebar, topbar, command palette, providers
  body/                 the SVG body map          charts/     hand-rolled SVG charts
  dashboard/            KPIs, focus card, planner, forecast, insights
  log/  timer/  onboarding/  notifications/  auth/  brand/  fx/

lib/
  domain/               pure logic — zero React imports, trivially unit-testable
    types.ts            the shared vocabulary (MuscleKey, Session, Readiness…)
    muscles.ts          13 muscle groups, recovery windows, SVG path geometry
    recovery.ts         the recovery engine: readiness, colour, split scoring, insights
    health.ts           health profile, injury/condition caution engine, nutrition data
  state/                React context providers
    store.tsx           sessions + settings + health, persistence, cloud sync
    auth.tsx            Supabase session
    theme.tsx           light/dark/system
  supabase.ts  photos.ts  utils.ts  constants.ts

supabase/               schema.sql + migration-02-health.sql (tables, RLS, seed data)
```

**The one rule:** `lib/domain` never imports React, and `components/` never contains
business logic. Everything the app *knows* about training lives in four pure modules that
you could run in a unit test or on a server without a browser.

### How a workout flows through the app

```
Log dialog → store.addSession() ──┬── localStorage        (always, instantly)
                                  └── Supabase upsert     (only when signed in)
                                            │
                    store re-renders with the new session list
                                            │
        ┌───────────────────────────────────┼───────────────────────────────┐
   readiness()                         suggest()                      insights()
   per muscle: % recovered        best split by readiness        coaching observations
        │                                   │                               │
   body map colours              "Today's focus" card             Coach insights card
   forecast "ready at"           auto-planned week
```

`readiness()` is the heart of it, and it is pure arithmetic:

```
elapsed = now − last_session_hitting_this_muscle
needed  = base_recovery_hours × intensity_multiplier   (light 0.75 / moderate 1 / intense 1.25)
percent = clamp(elapsed / needed × 100, 0, 100)
```

Nothing is stored as "current readiness" — it is **derived from timestamps on every
render**, against a `now` that ticks once a minute in the store. That is why the map
recovers while you watch it and why there is no cache to invalidate.

---

## Features

- **Interactive body map** — front + back SVG, 13 muscle groups, live colour interpolation,
  hover tooltips, fully keyboard-accessible.
- **Recovery engine** — per-muscle recovery windows (customisable) scaled by session intensity.
- **Smart split planner** — scores Push/Pull/Legs by readiness; suggests today's focus or a rest day.
- **Auto-planned week** — simulates your recovery forward 7 days and drafts a training week.
- **Recovery forecast** — exact "ready at" times for every fatigued muscle.
- **Health profile** — injuries and medical conditions gate the advice: a knee injury outlines
  the affected muscles on the map and warns you before leg day; hypertension flags stimulant
  supplements.
- **Nutrition** — food and supplement suggestions filtered by your goal and conditions.
- **Progress photos** — private before/after compare slider, stored in IndexedDB, never uploaded.
- **Rest timer** — floating timer with presets, +30s, pause and an end-of-rest chime.
- **Coach insights** — neglected muscles, push/pull imbalance, volume trends, streaks, blind spots.
- **History** — search, filters, sorting, pagination, bulk delete, column visibility, CSV export.
- **Analytics** — 30-day volume, split donut, 8-week trend, 16-week heatmap.
- **Cloud sync** — merge-on-login, row-level security; your Supabase, your data.
- **Themes** — tuned light + dark, system-aware, persisted, zero flash on load.
- **Command palette** — ⌘K for everything.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| ⌘/Ctrl K | Command palette |
| L | Log workout |
| R | Rest timer |
| T | Toggle theme |
| G then D / B / H / A / Y / S | Dashboard / Body Map / History / Analytics / Health / Settings |

---

## Tech stack — and why

| Choice | Why |
| --- | --- |
| **Next.js 14, App Router** | File-system routing, one toolchain for build/bundle/lint, zero-config code splitting. Every route is static-rendered — the whole app deploys as static files. |
| **TypeScript (strict)** | `MuscleKey` is a 13-member union, so a typo in a muscle name is a compile error and every `Record<MuscleKey, …>` is exhaustive by construction. |
| **Tailwind CSS + CSS variables** | Utilities for layout, CSS custom properties for the palette — theming is one class on `<html>`, with no React re-render. |
| **React Context, no Redux** | One writer (the store), a handful of readers, ~10 actions. Redux or Zustand would be ceremony for a state tree this small. |
| **Framer Motion** | Declarative enter/exit animation — `AnimatePresence` is what lets dialogs and toasts unmount gracefully. |
| **Supabase** | Postgres + auth + RLS with no server to write. RLS moves authorisation into the database, so there is no API layer to get wrong. |
| **Hand-rolled SVG charts** | Four small charts. A charting library would have cost more bundle than the ~250 lines it replaced, and would not inherit the theme tokens. |
| **localStorage + IndexedDB** | Local-first: the app is fully useful before you have an account. IndexedDB for photos, because blobs do not fit in localStorage. |

## Licence

MIT
