# BookKar 🇵🇰

**Book in 30 seconds. No app. No calls. No missed customers.**

One SaaS product, many salons. Every salon gets its own public booking page
(`bookkar.pk/s/your-salon`) sharing one booking engine, one design system and one admin.
Built for Lahore — Asia/Karachi time, PKR pricing, WhatsApp-first confirmations.

## Quick start (local, 2 terminals)

```bash
npm install
npm run server   # terminal 1 — API + PostgreSQL (PGlite, persisted to server/.data)
npm run dev      # terminal 2 — web app on http://localhost:5173
```

Open http://localhost:5173 — demo data is seeded automatically on first load.

**Demo accounts** (password `demo1234`):

| Role         | Email              | Lands on  |
| ------------ | ------------------ | --------- |
| Salon owner  | `glow@bookkar.pk`  | `/owner`  |
| Super admin  | `admin@bookkar.pk` | `/admin`  |

Demo salons: **Glow Salon** (`/s/glow-salon`), **Cutting Edge** (`/s/cutting-edge`),
**HER by Shelby's Style** (`/s/her-shelbys`). Glow Salon comes with 3 bookings today
(2 confirmed, 1 pending).

## Run the acceptance tests

```bash
npm run server && npm run dev   # both running, then:
node scripts/acceptance.mjs     # 50 checks covering all 8 acceptance criteria
```

## Production: Supabase + Vercel

The app ships with **two data layers behind one interface** (`src/lib/data/`):

- **Supabase** (production) — set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` and the
  app talks straight to Supabase: Postgres + Auth + **Row Level Security** enforced server-side.
- **Local API** (dev/preview) — a bundled Express server on real PostgreSQL (PGlite/WASM,
  persisted to disk) that implements the identical schema and business rules. Used only when
  the Supabase env vars are absent.

### Supabase setup

1. Create a project at supabase.com.
2. SQL Editor → run **`supabase/schema.sql`** (whole file). It creates all tables
   (`salons`, `services`, `bookings`, `salon_owners`, `admin_logs`), RLS policies,
   the partial unique index that guarantees *one booking per salon/date/slot*
   (cancelled frees the slot, done stays blocked), admin RPCs, and the demo data.
3. If the two demo users fail to seed via SQL, create them in
   Authentication → Users (`admin@bookkar.pk`, `glow@bookkar.pk` / `demo1234`) —
   the `salon_owners` links already exist with fixed UUIDs.
4. Copy Project URL + anon key into `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.

### Deploy to Vercel

```bash
vercel            # framework: Vite · build: npm run build · output: dist
```

Add the two env vars in the Vercel dashboard. SPA rewrites are in `vercel.json`.

## Security model (RLS)

- **Customers (anon, no login):** can read salons/services and *create* bookings only —
  and only if the salon is **active + paid**, the date is within [today, today+7] (Asia/Karachi)
  and the slot hasn't passed. They can never read other customers' bookings.
- **Salon owners:** read/update only their own salon, services and bookings (via `salon_owners`).
  Settings go through `owner_update_salon()` which cannot touch payment/active flags.
- **Admin:** `is_admin()` gates all admin RPCs (`admin_set_paid`, `admin_set_active`,
  `admin_add_salon`, `admin_update_salon`, `admin_delete_salon`) — every action writes to `admin_logs`.

## Project structure

```
src/
  lib/time.ts        Asia/Karachi engine — slot grid (45 min), date math, validation
  lib/format.ts      PKR formatting, phone mask, wa.me templates
  lib/data/          DataApi interface + local & supabase implementations
  components/        Design system: tape cards, sticker badges, toast, confetti
  pages/             Landing, /salons, /s/[slug], /login, owner/*, admin/*
server/              Local API (Express + PGlite) — same rules, dev/preview only
supabase/schema.sql  Production schema + RLS + RPCs + seed
scripts/acceptance.mjs
```

## V1 scope (intentionally excluded)

No customer accounts, no card payments (manual JazzCash/Easypaisa/Bank + WhatsApp screenshot
→ admin *Mark Paid*), no staff/payroll/inventory/reviews, no real WhatsApp API (wa.me deep
links only), no native apps, no per-salon custom layouts, no multi-branch.
