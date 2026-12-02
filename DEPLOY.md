# BookKar — Production Deploy Checklist (Vercel + Supabase)

The codebase is production-clean: **no demo salons, no demo bookings, no demo logins**.
Follow this list top to bottom.

**Supabase project ID:** `ctdethwbpqcvlupeaucb`
→ Project URL: `https://ctdethwbpqcvlupeaucb.supabase.co`
→ `VITE_SUPABASE_URL=https://ctdethwbpqcvlupeaucb.supabase.co`

## 1. Supabase (clean database)

1. Open the project `ctdethwbpqcvlupeaucb` at [supabase.com](https://supabase.com).
2. SQL Editor → paste **`supabase/schema.sql`** → Run. It creates:
   - tables `salons`, `services`, `bookings`, `salon_owners`, `admin_logs`
   - RLS policies on every table (public read salons/services, public **insert-only** bookings
     gated on active+paid salon and valid date/time, owners scoped to their own rows,
     admin-only RPCs and logs)
   - partial unique index `bookings_active_slot_unique` — one booking per salon/date/slot,
     cancelled frees the slot, done stays blocked
   - RPCs: `get_booked_slots`, `owner_update_salon`, `admin_set_active`, `admin_set_paid`,
     `admin_add_salon`, `admin_update_salon`, `admin_delete_salon`
   - **NO seed data** — the project starts at 0 salons / 0 bookings / 0 users.
3. Copy Project URL → `VITE_SUPABASE_URL`, anon key → `VITE_SUPABASE_ANON_KEY`
   (anon key is safe to expose — RLS is the security boundary).

## 2. Bootstrap your admin (first login)

1. Authentication → Users → **Add user** → your real email + a strong password
   (enable "Auto Confirm User").
2. SQL Editor → link the role:

```sql
insert into public.salon_owners (user_id, role)
  select id, 'admin' from auth.users where email = 'you@yourdomain.pk';
```

3. Log in on the deployed app → `/admin` → **Add Salon** (name, slug, area, WhatsApp,
   3 services). Then link the salon owner:

```sql
insert into public.salon_owners (user_id, salon_id, role)
  select u.id, s.id, 'owner' from auth.users u, public.salons s
  where u.email = 'owner@yoursalon.pk' and s.slug = 'your-salon';
```

> Old demo credentials (`glow@bookkar.pk`, `admin@bookkar.pk`, `demo1234`) do not exist
> anywhere in the schema or code — they cannot work.

## 3. Deploy to Vercel

Option A — Dashboard: Import the GitHub repo → Framework **Vite** →
Build `npm run build` → Output `dist` → add the two env vars (Production) → Deploy.

Option B — CLI:

```bash
npm i -g vercel && vercel link && vercel env add VITE_SUPABASE_URL production \
  && vercel env add VITE_SUPABASE_ANON_KEY production && vercel --prod
```

`vercel.json` already rewrites all routes to `index.html` (SPA).

## 4. Verify RLS (run with the two test users you created)

```sql
-- anon cannot read bookings at all:
--   curl "$SUPABASE_URL/rest/v1/bookings?select=*" -H "apikey: $ANON_KEY"   → []
-- anon cannot insert a booking into a paused salon:
--   curl -X POST "$SUPABASE_URL/rest/v1/bookings" -H "apikey: $ANON_KEY" \
--        -H "Prefer: return=representation" -d '{...salon paused...}'        → RLS error
-- owner cannot read another salon's bookings:
--   select set_config('request.jwt.claims', json, true) -- or simply test in-app
```

In-app checks (2 browser windows):
- **Owner window:** sees only their salon in `/owner`; other salons' bookings never load.
- **Admin window:** sees all salons and bookings in `/admin`.
- **Incognito (customer):** no login → can book; after booking, **cannot** list bookings
  via the API (RLS returns `[]`).

## 5. Live-URL acceptance (the same checks scripts/acceptance.mjs runs locally)

- [ ] Landing shows **"New salons joining soon — Get BookKar to be first in your area"** (0 salons)
- [ ] `/salons` shows **"No salons live yet"** + WhatsApp button
- [ ] Demo logins `glow@bookkar.pk` / `admin@bookkar.pk` + `demo1234` → rejected
- [ ] Admin → Add Salon → salon appears on `/salons` and `/s/[slug]`
- [ ] Customer books a slot → appears in Owner Today view
- [ ] Same slot twice → blocked ("That slot was just booked")
- [ ] Admin pauses salon → `/s/[slug]` shows Bookings Paused, hidden from `/salons`
- [ ] Mark Paid → Paid Until = 1st of next month, Overdue cleared
- [ ] 375px width: no horizontal scroll anywhere
- [ ] `grep -ri pglite dist/` → empty (production bundle has no local database)
