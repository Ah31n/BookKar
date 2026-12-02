-- BookKar local dev schema (PGlite). Mirrors supabase/schema.sql tables.
-- Auth is emulated with local_auth_users + sessions (Supabase Auth in prod).

create table if not exists local_auth_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  role text not null default 'owner',
  created_at timestamptz not null default now()
);

create table if not exists salons (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  area text not null,
  address text not null default '',
  phone text not null default '',
  whatsapp_number text not null default '',
  photo_color text not null default '#034102',
  accent_color text not null default '#FF5400',
  rating numeric(2,1) not null default 4.9,
  open_time text not null default '10:00 AM',
  close_time text not null default '08:00 PM',
  off_days text[] not null default '{}',
  closed_today boolean not null default false,
  is_active boolean not null default true,
  is_paid boolean not null default false,
  paid_until date,
  created_at timestamptz not null default now()
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  name text not null,
  price_pkr int not null check (price_pkr >= 0),
  duration_mins int not null check (duration_mins > 0),
  category text not null check (category in ('Hair','Facial','Makeup','Nails')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  service_id uuid references services(id) on delete set null,
  service_name text not null,
  customer_name text not null,
  customer_phone text not null,
  notes text not null default '',
  date date not null,
  time_slot text not null,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','done')),
  created_at timestamptz not null default now()
);

create unique index if not exists bookings_active_slot_unique
  on bookings (salon_id, date, time_slot)
  where status in ('pending','confirmed','done');

create index if not exists bookings_salon_date_idx on bookings (salon_id, date);

create table if not exists sessions (
  token uuid primary key default gen_random_uuid(),
  user_id uuid not null references local_auth_users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists salon_owners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references local_auth_users(id) on delete cascade,
  salon_id uuid references salons(id) on delete cascade,
  role text not null check (role in ('owner','admin')),
  unique (user_id, salon_id)
);

create table if not exists admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_action text not null,
  salon_id uuid references salons(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);
