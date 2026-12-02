# BookKar 🇵🇰

**Book in 30 seconds. No app. No calls. No missed customers.**

One SaaS product, many salons. Every salon gets its own public booking page
(`bookkar.pk/s/your-salon`) sharing one booking engine, one design system and one admin.
Built for Lahore — Asia/Karachi time, PKR pricing, WhatsApp-first confirmations.

**Production-clean:** the app ships with **zero demo data**. Empty database = empty app
(landing shows "New salons joining soon", admin shows 0 salons / 0 bookings / 0 revenue).
There are no demo logins — accounts are created by the operator.

## Quick start (local, 2 terminals)

```bash
npm install
npm run server   # terminal 1 — API + PostgreSQL (PGlite, persisted to server/.data)
npm run dev      # terminal 2 — web app on http://localhost:5173
```

Create your first accounts (local equivalent of production bootstrap):

```bash
node scripts/local-user.mjs add you@bookkar.pk strongpass123 admin
# log in at /login → /admin → Add Salon → link an owner:
node scripts/local-user.mjs add owner@yoursalon.pk strongpass123 owner <salonId from the salon URL>
```

## Run the acceptance tests

```bash
npm run server && npm run dev   # both running, then:
node scripts/acceptance.mjs     # bootstraps fixtures, verifies everything, cleans up
node scripts/smoke.mjs          # headless full-frontend module-graph check
```

## Production: Supabase + Vercel

See **[DEPLOY.md](DEPLOY.md)** for the full step-by-step (clean schema, bootstrap admin,
RLS verification, Vercel deploy, live-URL checklist).

The app ships with **two data layers behind one interface** (`src/lib/data/`):

- **Supabase** (production) — set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` and the
  app talks straight to Supabase: Postgres + Auth + **Row Level Security** enforced server-side.
  With no env vars set, no demo/fallback data is used — API calls fail loudly instead.
- **Local API** (dev/preview) — a bundled Express server on real PostgreSQL (PGlite/WASM,
  persisted to disk) that implements the identical schema and business rules. Dev only —
  **PGlite never ships in the production bundle** (verify: `grep -ri pglite dist/` → empty).

### Supabase setup

1. Create a project at supabase.com.
2. SQL Editor → run **`supabase/schema.sql`** (whole file, clean project). Tables, RLS,
   admin RPCs, the slot-uniqueness index — **no seed data**.
3. Create your real users in Authentication → Users, then link roles (see the bootstrap
   block at the bottom of `schema.sql`).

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
supabase/schema.sql  Production schema + RLS + RPCs (no seed data)
scripts/             acceptance.mjs · smoke.mjs · local-user.mjs
```

## V1 scope (intentionally excluded)

No customer accounts, no card payments (manual JazzCash/Easypaisa/Bank + WhatsApp screenshot
→ admin *Mark Paid*), no staff/payroll/inventory/reviews, no real WhatsApp API (wa.me deep
links only), no native apps, no per-salon custom layouts, no multi-branch.
