-- ============================================================
-- BookKar — Supabase schema + Row Level Security
-- Run this whole file in the Supabase SQL Editor (or `supabase db push`).
-- Timezone: Asia/Karachi · Currency: PKR
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- TABLES
-- ------------------------------------------------------------

create table if not exists public.salons (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  area text not null,
  address text not null default '',
  phone text not null default '',
  whatsapp_number text not null default '',
  photo_color text not null default '#034102',   -- header block color
  accent_color text not null default '#FF5400',
  rating numeric(2,1) not null default 4.9,      -- display badge on public page
  open_time text not null default '10:00 AM',
  close_time text not null default '08:00 PM',
  off_days text[] not null default '{}',
  closed_today boolean not null default false,
  is_active boolean not null default true,
  is_paid boolean not null default false,
  paid_until date,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  name text not null,
  price_pkr int not null check (price_pkr >= 0),
  duration_mins int not null check (duration_mins > 0),
  category text not null check (category in ('Hair','Facial','Makeup','Nails')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null,
  customer_name text not null,
  customer_phone text not null,
  notes text not null default '',
  date date not null,
  time_slot text not null,                        -- e.g. '02:00 PM'
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','done')),
  created_at timestamptz not null default now()
);

-- ONE booking per salon per date per slot. Cancelled rows are excluded so
-- cancelling frees the slot; 'done' stays blocked for that day.
create unique index if not exists bookings_active_slot_unique
  on public.bookings (salon_id, date, time_slot)
  where status in ('pending','confirmed','done');

create index if not exists bookings_salon_date_idx on public.bookings (salon_id, date);

create table if not exists public.salon_owners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  salon_id uuid references public.salons(id) on delete cascade,  -- null for role='admin'
  role text not null check (role in ('owner','admin')),
  unique (user_id, salon_id)
);

create table if not exists public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_action text not null,
  salon_id uuid references public.salons(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- HELPER FUNCTIONS (security definer so RLS policies can use them)
-- ------------------------------------------------------------

create or replace function public.karachi_date() returns date
language sql stable security definer set search_path = public as
$$ select (now() at time zone 'Asia/Karachi')::date $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.salon_owners where user_id = auth.uid() and role = 'admin') $$;

create or replace function public.is_salon_owner(p_salon uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.salon_owners where user_id = auth.uid() and salon_id = p_salon) $$;

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ------------------------------------------------------------

alter table public.salons       enable row level security;
alter table public.services     enable row level security;
alter table public.bookings     enable row level security;
alter table public.salon_owners enable row level security;
alter table public.admin_logs   enable row level security;

-- SALONS ------------------------------------------------------
-- Public can read every salon ROW (the public page must render a
-- "Bookings Paused" screen for inactive/unpaid salons). The discover list
-- only queries active salons, and booking INSERT (below) is blocked unless
-- the salon is active AND paid — that is where the rule is enforced.
create policy "salons readable by public"
  on public.salons for select to anon, authenticated using (true);
-- Writes happen only through admin RPCs (no direct grant).

-- SERVICES ----------------------------------------------------
create policy "services readable by public"
  on public.services for select to anon, authenticated using (true);
create policy "owners manage own services"
  on public.services for all to authenticated
  using (is_admin() or is_salon_owner(salon_id))
  with check (is_admin() or is_salon_owner(salon_id));

-- BOOKINGS ----------------------------------------------------
create policy "staff reads own bookings"
  on public.bookings for select to authenticated
  using (is_admin() or is_salon_owner(salon_id));

create policy "public creates bookings"
  on public.bookings for insert to anon, authenticated with check (
    status = 'pending'
    and exists (select 1 from public.salons s
                where s.id = salon_id and s.is_active = true and s.is_paid = true)
    and date >= public.karachi_date()
    and date <= public.karachi_date() + 7
    and (date > public.karachi_date()
         or time_slot::time > (now() at time zone 'Asia/Karachi')::time)
  );

create policy "staff updates own bookings"
  on public.bookings for update to authenticated
  using (is_admin() or is_salon_owner(salon_id))
  with check (is_admin() or is_salon_owner(salon_id));

-- SALON_OWNERS ------------------------------------------------
create policy "owners read own link"
  on public.salon_owners for select to authenticated
  using (user_id = auth.uid() or is_admin());

-- ADMIN_LOGS --------------------------------------------------
create policy "admin reads logs"
  on public.admin_logs for select to authenticated using (is_admin());

-- GRANTS (writes on salons/admin_logs go only through definer RPCs)
grant select on public.salons to anon, authenticated;
grant select, insert on public.bookings to anon;
grant select on public.bookings to authenticated;
grant select, insert, update, delete on public.services to authenticated;
grant select on public.salon_owners to authenticated;
grant select on public.admin_logs to authenticated;

-- ------------------------------------------------------------
-- PUBLIC RPC: which slots are taken for a salon+date
-- ------------------------------------------------------------

create or replace function public.get_booked_slots(p_salon uuid, p_date date)
returns text[]
language sql stable security definer set search_path = public as
$$
  select coalesce(array_agg(time_slot order by time_slot), '{}')
  from public.bookings
  where salon_id = p_salon and date = p_date
    and status in ('pending','confirmed','done');
$$;

grant execute on function public.get_booked_slots(uuid, date) to anon, authenticated;

-- ------------------------------------------------------------
-- OWNER RPC: update own salon settings (never payment/active flags)
-- ------------------------------------------------------------

create or replace function public.owner_update_salon(p_salon uuid, p_patch jsonb)
returns void
language plpgsql security definer set search_path = public as
$$
begin
  if not public.is_salon_owner(p_salon) then
    raise exception 'not your salon';
  end if;
  update public.salons set
    name           = coalesce(p_patch->>'name', name),
    area           = coalesce(p_patch->>'area', area),
    address        = coalesce(p_patch->>'address', address),
    whatsapp_number= coalesce(p_patch->>'whatsapp_number', whatsapp_number),
    phone          = coalesce(p_patch->>'phone', phone),
    accent_color   = coalesce(p_patch->>'accent_color', accent_color),
    open_time      = coalesce(p_patch->>'open_time', open_time),
    close_time     = coalesce(p_patch->>'close_time', close_time),
    off_days       = coalesce((p_patch->'off_days')::text[], off_days),
    closed_today   = coalesce((p_patch->>'closed_today')::boolean, closed_today)
  where id = p_salon;
end;
$$;

grant execute on function public.owner_update_salon(uuid, jsonb) to authenticated;

-- ------------------------------------------------------------
-- ADMIN RPCs (each verifies role='admin' in salon_owners)
-- ------------------------------------------------------------

create or replace function public.admin_assert() returns void
language plpgsql security definer set search_path = public as
$$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
end;
$$;

create or replace function public.admin_set_active(p_salon uuid, p_active boolean)
returns void
language plpgsql security definer set search_path = public as
$$
begin
  perform public.admin_assert();
  update public.salons set is_active = p_active where id = p_salon;
  insert into public.admin_logs (admin_action, salon_id, note)
  values (case when p_active then 'resume' else 'pause' end, p_salon, null);
end;
$$;

create or replace function public.admin_set_paid(p_salon uuid, p_paid boolean)
returns void
language plpgsql security definer set search_path = public as
$$
declare v_until date;
begin
  perform public.admin_assert();
  if p_paid then
    v_until := date_trunc('month', public.karachi_date())::date + interval '1 month';
    update public.salons set is_paid = true, paid_until = v_until where id = p_salon;
    insert into public.admin_logs (admin_action, salon_id, note)
    values ('mark_paid', p_salon, 'Paid until ' || v_until || ' (received on WhatsApp: JazzCash/Easypaisa/Bank screenshot)');
  else
    update public.salons set is_paid = false where id = p_salon;
    insert into public.admin_logs (admin_action, salon_id, note) values ('mark_unpaid', p_salon, null);
  end if;
end;
$$;

create or replace function public.admin_add_salon(p_payload jsonb)
returns public.salons
language plpgsql security definer set search_path = public as
$$
declare v_salon public.salons; v_svc jsonb;
begin
  perform public.admin_assert();
  insert into public.salons (slug, name, area, address, phone, whatsapp_number,
                             photo_color, accent_color, is_active, is_paid, paid_until)
  values (
    lower(p_payload->>'slug'),
    p_payload->>'name',
    coalesce(p_payload->>'area', 'Gulberg'),
    coalesce(p_payload->>'address', ''),
    coalesce(p_payload->>'phone', ''),
    coalesce(p_payload->>'whatsapp_number', ''),
    coalesce(p_payload->>'photo_color', '#034102'),
    coalesce(p_payload->>'accent_color', '#FF5400'),
    true, true, date_trunc('month', public.karachi_date())::date + interval '1 month'
  )
  returning * into v_salon;

  if jsonb_typeof(p_payload->'services') = 'array' then
    for v_svc in select * from jsonb_array_elements(p_payload->'services') loop
      insert into public.services (salon_id, name, price_pkr, duration_mins, category)
      values (v_salon.id, v_svc->>'name', (v_svc->>'price_pkr')::int, (v_svc->>'duration_mins')::int,
              coalesce(v_svc->>'category', 'Hair'));
    end loop;
  end if;

  insert into public.admin_logs (admin_action, salon_id, note)
  values ('add_salon', v_salon.id, 'Added ' || v_salon.name || ' (setup fee 10,000 PKR one-time)');
  return v_salon;
end;
$$;

create or replace function public.admin_update_salon(p_salon uuid, p_patch jsonb)
returns void
language plpgsql security definer set search_path = public as
$$
begin
  perform public.admin_assert();
  update public.salons set
    name            = coalesce(p_patch->>'name', name),
    area            = coalesce(p_patch->>'area', area),
    address         = coalesce(p_patch->>'address', address),
    phone           = coalesce(p_patch->>'phone', phone),
    whatsapp_number = coalesce(p_patch->>'whatsapp_number', whatsapp_number),
    accent_color    = coalesce(p_patch->>'accent_color', accent_color),
    slug            = coalesce(p_patch->>'slug', slug)
  where id = p_salon;
  insert into public.admin_logs (admin_action, salon_id, note)
  values ('edit_salon', p_salon, 'Details updated');
end;
$$;

create or replace function public.admin_delete_salon(p_salon uuid)
returns void
language plpgsql security definer set search_path = public as
$$
declare v_name text;
begin
  perform public.admin_assert();
  select name into v_name from public.salons where id = p_salon;
  delete from public.salons where id = p_salon;  -- services/bookings cascade
  insert into public.admin_logs (admin_action, salon_id, note)
  values ('delete_salon', null, 'Deleted salon ' || coalesce(v_name, p_salon::text));
end;
$$;

grant execute on function public.admin_set_active(uuid, boolean) to authenticated;
grant execute on function public.admin_set_paid(uuid, boolean) to authenticated;
grant execute on function public.admin_add_salon(jsonb) to authenticated;
grant execute on function public.admin_update_salon(uuid, jsonb) to authenticated;
grant execute on function public.admin_delete_salon(uuid) to authenticated;
grant execute on function public.admin_assert() to authenticated;

-- ============================================================
-- DEMO DATA (first load) — idempotent
-- ============================================================

-- Demo auth users. If this fails on your Supabase project, simply create the
-- two users from Dashboard → Authentication → Add user (emails + password
-- demo1234) and skip to the salon_owners inserts, matching the ids.
do $$
declare
  v_admin uuid := '11111111-1111-1111-1111-111111111111';
  v_glow  uuid := '22222222-2222-2222-2222-222222222222';
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                          email_confirmed_at, created_at, updated_at,
                          raw_user_meta_data, raw_app_meta_data)
  values ('00000000-0000-0000-0000-000000000000', v_admin, 'authenticated', 'authenticated',
          'admin@bookkar.pk', crypt('demo1234', 'bf'), now(), now(), now(),
          '{"provider":"email","providers":["email"]}', '{}'),
         ('00000000-0000-0000-0000-000000000000', v_glow, 'authenticated', 'authenticated',
          'glow@bookkar.pk', crypt('demo1234', 'bf'), now(), now(), now(),
          '{"provider":"email","providers":["email"]}', '{}')
  on conflict (id) do nothing;

  insert into auth.identities (id, user_id, provider_id, identity_data, last_sign_in_at, created_at, updated_at)
  values (v_admin, v_admin, 'email', jsonb_build_object('sub', v_admin, 'email', 'admin@bookkar.pk', 'email_verified', true), now(), now(), now()),
         (v_glow, v_glow, 'email', jsonb_build_object('sub', v_glow, 'email', 'glow@bookkar.pk', 'email_verified', true), now(), now(), now())
  on conflict (provider_id, id) do nothing;
exception when others then
  raise notice 'auth users seed skipped (%) — create demo users in the dashboard instead', sqlerrm;
end $$;

-- Salons ------------------------------------------------------
insert into public.salons (id, slug, name, area, address, phone, whatsapp_number,
                           photo_color, accent_color, rating, is_active, is_paid, paid_until)
values
  ('a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1', 'glow-salon', 'Glow Salon', 'DHA Phase 5',
   'Shop 12, Radnik Plaza, Commercial Market, DHA Phase 5, Lahore', '0321-1111111', '0328-4555527',
   '#034102', '#FF5400', 4.9, true, true,
   date_trunc('month', (now() at time zone 'Asia/Karachi')::date)::date + interval '1 month'),
  ('b2222222-b2b2-b2b2-b2b2-b2b2b2b2b2b2', 'cutting-edge', 'Cutting Edge', 'Johar Town',
   'Shop 4, Abid Market Rd, Block B1, Johar Town, Lahore', '0345-2222222', '0345-2222222',
   '#1D1D1D', '#D9FF3D', 4.7, true, true,
   date_trunc('month', (now() at time zone 'Asia/Karachi')::date)::date + interval '1 month'),
  ('c3333333-c3c3-c3c3-c3c3-c3c3c3c3c3c3', 'her-shelbys', 'HER by Shelby''s Style', 'DHA Phase 6',
   '2nd Floor, Y Block Market, DHA Phase 6, Lahore', '0333-3333333', '0333-3333333',
   '#5E0B3D', '#FFC2D1', 4.8, true, true,
   date_trunc('month', (now() at time zone 'Asia/Karachi')::date)::date + interval '1 month')
on conflict (slug) do nothing;

-- Services ----------------------------------------------------
insert into public.services (salon_id, name, price_pkr, duration_mins, category)
select s.id, v.name, v.price, v.mins, v.cat
from public.salons s
join (values
  ('glow-salon','Women Haircut',2500,45,'Hair'),
  ('glow-salon','Facial',5000,60,'Facial'),
  ('glow-salon','Manicure',3000,40,'Nails'),
  ('cutting-edge','Men Haircut',1500,30,'Hair'),
  ('cutting-edge','Beard Trim',800,20,'Hair'),
  ('cutting-edge','Hair Wash + Style',1200,30,'Hair'),
  ('her-shelbys','Bridal Makeup',25000,120,'Makeup'),
  ('her-shelbys','Party Makeup',12000,90,'Makeup'),
  ('her-shelbys','Hair Spa',6000,60,'Hair')
) as v(slug,name,price,mins,cat) on v.slug = s.slug
where not exists (
  select 1 from public.services x where x.salon_id = s.id and x.name = v.name
);

-- Salon owner link --------------------------------------------
insert into public.salon_owners (user_id, salon_id, role)
values ('22222222-2222-2222-2222-222222222222',
        (select id from public.salons where slug='glow-salon'), 'owner'),
       ('11111111-1111-1111-1111-111111111111', null, 'admin')
on conflict (user_id, salon_id) do nothing;

-- Glow Salon: 3 bookings today (2 confirmed, 1 pending) --------
do $$
declare
  v_salon uuid := (select id from public.salons where slug='glow-salon');
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if not exists (select 1 from public.bookings where salon_id = v_salon and date = v_today) then
    insert into public.bookings (salon_id, service_id, service_name, customer_name, customer_phone, date, time_slot, status)
    values
      (v_salon, (select id from public.services where salon_id = v_salon and name='Women Haircut'),
       'Women Haircut', 'Ayesha Khan', '0301-2223344', v_today, '11:30 AM', 'confirmed'),
      (v_salon, (select id from public.services where salon_id = v_salon and name='Facial'),
       'Facial', 'Fatima Noor', '0333-5556677', v_today, '01:45 PM', 'confirmed'),
      (v_salon, (select id from public.services where salon_id = v_salon and name='Manicure'),
       'Manicure', 'Zainab Ali', '0345-8889900', v_today, '03:15 PM', 'pending');
  end if;
end $$;
