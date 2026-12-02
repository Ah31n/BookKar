// BookKar local API server (dev/preview).
// Real PostgreSQL via PGlite (WASM Postgres, persisted to server/.data/pglite).
// In production the same tables/RLS live in Supabase — see supabase/schema.sql.
import express from "express";
import { PGlite } from "@electric-sql/pglite";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, ".data", "pglite");
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new PGlite(DATA_DIR);
let chain = Promise.resolve();
// PGlite returns date columns as JS Date — normalize to plain strings
// (YYYY-MM-DD for dates, full ISO for timestamps) so the API contract matches
// Supabase (which returns 'YYYY-MM-DD' for date columns).
function fixRow(r) {
  const out = { ...r };
  for (const k of Object.keys(out)) {
    if (out[k] instanceof Date) out[k] = k === "created_at" ? out[k].toISOString() : out[k].toISOString().slice(0, 10);
  }
  return out;
}
function q(sql, params = []) {
  const run = async () => (await db.query(sql, params)).rows.map(fixRow);
  const p = chain.then(run, run);
  chain = p.catch(() => {});
  return p;
}

const TZ = "Asia/Karachi";
const AREAS = ["DHA Phase 5", "DHA Phase 6", "Johar Town", "Bahria Town", "Gulberg"];
const CATEGORIES = ["Hair", "Facial", "Makeup", "Nails"];
const SLOT_STEP = 45;

// ---------- time helpers (mirror src/lib/time.ts) ----------
function karachiNow() {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now); // YYYY-MM-DD
  const t = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).format(now); // HH:MM:SS
  const [h, m, s] = t.split(":").map(Number);
  return { date, secs: h * 3600 + m * 60 + s, timeStr: t };
}
function minutesToLabel(mins) {
  const hh = Math.floor(mins / 60), mm = mins % 60;
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
}
function labelToMinutes(label) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(label).trim());
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[2]);
}
function parseLabelToSecs(label) {
  const m = labelToMinutes(label);
  return m === null ? null : m * 60;
}
function parseOpen(label) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(label).trim());
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[2]);
}
function slotsFor(openLabel, closeLabel) {
  const open = parseOpen(openLabel) ?? 600;
  const close = parseOpen(closeLabel) ?? 1200;
  const out = [];
  for (let t = open; t + SLOT_STEP <= close; t += SLOT_STEP) out.push(minutesToLabel(t));
  return out;
}
function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function weekday(dateStr) {
  return new Date(dateStr + "T12:00:00Z").getUTCDay();
}
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function normPhone(p) {
  const digits = String(p).replace(/\D/g, "");
  return /^03\d{9}$/.test(digits) ? digits : null;
}
const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

// ---------- boot ----------
async function boot() {
  const hasSalons = await q(`select to_regclass('public.salons') is not null as ok`);
  if (!hasSalons[0].ok) {
    const schema = fs.readFileSync(path.join(__dirname, "schema-local.sql"), "utf8");
    await db.exec(schema);
    console.log("[boot] schema created");
  }
  // demo users (email/password — emulating Supabase Auth locally)
  const hash = (pw) => crypto.createHash("sha256").update("bookkar-local|" + pw).digest("hex");
  await q(
    `insert into local_auth_users (email, password_hash, role) values ($1,$2,'admin') on conflict (email) do nothing`,
    ["admin@bookkar.pk", hash("demo1234")]
  );
  const glow = await q(`select id from salons where slug = 'glow-salon'`);
  await q(
    `insert into local_auth_users (email, password_hash, role) values ($1,$2,'owner') on conflict (email) do nothing`,
    ["glow@bookkar.pk", hash("demo1234")]
  );

  // demo salons
  const salons = await q(`select count(*)::int as c from salons`);
  if (salons[0].c === 0) {
    const kd = karachiNow().date;
    const paidUntil = addDays(kd.slice(0, 8) + "01", 0).replace(/-\d\d$/, "-01"); // 1st of this month
    const nextMonth1 = addDays(paidUntil, 31).slice(0, 8) + "01";
    await q(
      `insert into salons (id, slug, name, area, address, phone, whatsapp_number, photo_color, accent_color, rating, is_active, is_paid, paid_until) values
        ('a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1','glow-salon','Glow Salon','DHA Phase 5','Shop 12, Radnik Plaza, Commercial Market, DHA Phase 5, Lahore','0321-1111111','0328-4555527','#034102','#FF5400',4.9,true,true,$1),
        ('b2222222-b2b2-b2b2-b2b2-b2b2b2b2b2b2','cutting-edge','Cutting Edge','Johar Town','Shop 4, Abid Market Rd, Block B1, Johar Town, Lahore','0345-2222222','0345-2222222','#1D1D1D','#D9FF3D',4.7,true,true,$1),
        ('c3333333-c3c3-c3c3-c3c3-c3c3c3c3c3c3','her-shelbys','HER by Shelby''s Style','DHA Phase 6','2nd Floor, Y Block Market, DHA Phase 6, Lahore','0333-3333333','0333-3333333','#5E0B3D','#FFC2D1',4.8,true,true,$1)`,
      [nextMonth1]
    );
    await q(
      `insert into services (salon_id, name, price_pkr, duration_mins, category) values
        ('a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1','Women Haircut',2500,45,'Hair'),
        ('a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1','Facial',5000,60,'Facial'),
        ('a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1','Manicure',3000,40,'Nails'),
        ('b2222222-b2b2-b2b2-b2b2-b2b2b2b2b2b2','Men Haircut',1500,30,'Hair'),
        ('b2222222-b2b2-b2b2-b2b2-b2b2b2b2b2b2','Beard Trim',800,20,'Hair'),
        ('b2222222-b2b2-b2b2-b2b2-b2b2b2b2b2b2','Hair Wash + Style',1200,30,'Hair'),
        ('c3333333-c3c3-c3c3-c3c3-c3c3c3c3c3c3','Bridal Makeup',25000,120,'Makeup'),
        ('c3333333-c3c3-c3c3-c3c3-c3c3c3c3c3c3','Party Makeup',12000,90,'Makeup'),
        ('c3333333-c3c3-c3c3-c3c3-c3c3c3c3c3c3','Hair Spa',6000,60,'Hair')`
    );
    // owner + admin links
    await q(
      `insert into salon_owners (user_id, salon_id, role)
       select u.id, 'a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1', 'owner' from local_auth_users u where u.email='glow@bookkar.pk'`
    );
    await q(
      `insert into salon_owners (user_id, salon_id, role)
       select u.id, null, 'admin' from local_auth_users u where u.email='admin@bookkar.pk'`
    );
    // Glow Salon: 3 bookings today (2 confirmed, 1 pending) — on the 45-min grid
    await q(
      `insert into bookings (salon_id, service_id, service_name, customer_name, customer_phone, date, time_slot, status)
       select 'a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1', s.id, s.name, v.cname, v.cphone, $1, v.slot, v.status
       from (values
         ('Women Haircut','Ayesha Khan','0301-2223344','11:30 AM','confirmed'),
         ('Facial','Fatima Noor','0333-5556677','01:45 PM','confirmed'),
         ('Manicure','Zainab Ali','0345-8889900','03:15 PM','pending')
       ) as v(sname,cname,cphone,slot,status)
       join services s on s.salon_id='a1111111-a1a1-a1a1-a1a1-a1a1a1a1a1a1' and s.name = v.sname`,
      [kd]
    );
    console.log("[boot] demo data seeded");
  }
  console.log("[boot] ready");
}

// ---------- app ----------
const app = express();
app.use(express.json());

// async auth
async function getAuth(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (!token || !UUID_RE.test(token)) return null;
  const rows = await q(
    `select u.id, u.email, u.role, so.salon_id
     from sessions s join local_auth_users u on u.id = s.user_id
     left join salon_owners so on so.user_id = u.id
     where s.token = $1`,
    [token]
  );
  return rows[0] || null;
}
async function requireAuth(req, res) {
  const user = await getAuth(req);
  if (!user) {
    res.status(401).json({ error: "UNAUTHORIZED", message: "Login required" });
    return null;
  }
  return user;
}
async function requireOwner(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (!user.salon_id) {
    res.status(403).json({ error: "FORBIDDEN", message: "Salon owner only" });
    return null;
  }
  return user;
}
async function requireAdmin(req, res) {
  const user = await requireAuth(req, res);
  if (!user || user.role !== "admin") {
    if (!res.headersSent) res.status(403).json({ error: "FORBIDDEN", message: "Admin only" });
    return null;
  }
  return user;
}

const ah = (fn) => (req, res) => fn(req, res).catch((e) => {
  console.error(e);
  res.status(500).json({ error: "SERVER_ERROR", message: String(e.message || e) });
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
app.param("id", (req, res, next, id) => {
  if (!UUID_RE.test(id)) return res.status(400).json({ error: "BAD_ID", message: "Invalid id" });
  next();
});

const salonShape = (s) => ({ ...s, off_days: s.off_days || [], rating: Number(s.rating) });

// ---------- AUTH ----------
app.post("/api/auth/login", ah(async (req, res) => {
  const { email, password } = req.body || {};
  const hash = crypto.createHash("sha256").update("bookkar-local|" + String(password || "")).digest("hex");
  const rows = await q(`select id, email, role from local_auth_users where lower(email)=lower($1) and password_hash=$2`, [String(email || ""), hash]);
  if (!rows[0]) return res.status(401).json({ error: "BAD_CREDENTIALS", message: "Wrong email or password" });
  const token = crypto.randomUUID();
  await q(`insert into sessions (token, user_id) values ($1, $2)`, [token, rows[0].id]);
  const links = await q(`select salon_id from salon_owners where user_id = $1`, [rows[0].id]);
  res.json({ token, session: { email: rows[0].email, role: rows[0].role === "admin" ? "admin" : "owner", salonId: links[0]?.salon_id || null } });
}));

app.get("/api/auth/me", ah(async (req, res) => {
  const user = await getAuth(req);
  if (!user) return res.json({ session: null });
  res.json({ session: { email: user.email, role: user.role === "admin" ? "admin" : "owner", salonId: user.salon_id || null } });
}));

app.post("/api/auth/logout", ah(async (req, res) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (token) await q(`delete from sessions where token = $1`, [token]);
  res.json({ ok: true });
}));

// ---------- PUBLIC ----------
app.get("/api/salons", ah(async (req, res) => {
  const { area, category } = req.query;
  const rows = await q(`select * from salons where is_active = true order by created_at asc`);
  const ids = rows.map((s) => s.id);
  let services = [];
  if (ids.length) {
    services = await q(`select * from services where is_active = true and salon_id = any($1)`, [ids]);
  }
  let out = rows.map((s) => {
    const svc = services.filter((x) => x.salon_id === s.id);
    return {
      ...salonShape(s),
      services_count: svc.length,
      from_price: svc.length ? Math.min(...svc.map((x) => x.price_pkr)) : null,
      categories: [...new Set(svc.map((x) => x.category))],
    };
  });
  if (area) out = out.filter((s) => s.area === area);
  if (category) out = out.filter((s) => s.categories.includes(category));
  res.json({ salons: out });
}));

app.get("/api/salons/slug/:slug", ah(async (req, res) => {
  const rows = await q(`select * from salons where slug = $1`, [req.params.slug]);
  if (!rows[0]) return res.status(404).json({ error: "NOT_FOUND", message: "Salon not found" });
  const salon = salonShape(rows[0]);
  const open = salon.is_active && salon.is_paid;
  const services = open
    ? await q(`select * from services where salon_id = $1 and is_active = true order by created_at asc`, [salon.id])
    : [];
  res.json({ salon, services, open });
}));

app.get("/api/salons/:id/slots", ah(async (req, res) => {
  const { date } = req.query;
  const rows = await q(`select * from salons where id = $1`, [req.params.id]);
  if (!rows[0] || !date) return res.status(400).json({ error: "BAD_REQUEST", message: "salon + date required" });
  const salon = rows[0];
  const booked = (
    await q(`select time_slot from bookings where salon_id = $1 and date = $2 and status in ('pending','confirmed','done')`, [salon.id, date])
  ).map((r) => r.time_slot);
  const kd = karachiNow();
  const closedToday = salon.closed_today && date === kd.date;
  const offDay = (salon.off_days || []).map((d) => d.slice(0, 3)).includes(WEEKDAYS[weekday(date)]);
  res.json({ booked, closed: closedToday, off_day: offDay, slots: slotsFor(salon.open_time, salon.close_time) });
}));

app.post("/api/bookings", ah(async (req, res) => {
  const { salon_id, service_id, date, time_slot, customer_name, customer_phone, notes } = req.body || {};
  const kd = karachiNow();

  const salonRows = await q(`select * from salons where id = $1`, [salon_id]);
  const salon = salonRows[0];
  if (!salon) return res.status(404).json({ error: "NOT_FOUND", message: "Salon not found" });
  if (!salon.is_active || !salon.is_paid) return res.status(403).json({ error: "PAUSED", message: "Bookings paused" });

  if (!customer_name || !String(customer_name).trim()) return res.status(400).json({ error: "INVALID_NAME", message: "Name is required" });
  const phone = normPhone(customer_phone);
  if (!phone) return res.status(400).json({ error: "INVALID_PHONE", message: "Phone must be 11 digits starting with 03" });

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return res.status(400).json({ error: "INVALID_DATE", message: "Bad date" });
  if (date < kd.date) return res.status(400).json({ error: "INVALID_DATE", message: "Cannot book past dates" });
  if (date > addDays(kd.date, 7)) return res.status(400).json({ error: "INVALID_DATE", message: "Cannot book more than 7 days ahead" });
  if ((salon.off_days || []).map((d) => d.slice(0, 3)).includes(WEEKDAYS[weekday(date)]))
    return res.status(400).json({ error: "OFF_DAY", message: "Salon is closed on this day" });
  if (salon.closed_today && date === kd.date) return res.status(400).json({ error: "CLOSED_TODAY", message: "Salon is closed today" });

  const validSlots = slotsFor(salon.open_time, salon.close_time);
  if (!validSlots.includes(time_slot)) return res.status(400).json({ error: "INVALID_SLOT", message: "Invalid time slot" });
  if (date === kd.date && (parseLabelToSecs(time_slot) ?? 0) <= kd.secs)
    return res.status(400).json({ error: "PAST_TIME", message: "That time has already passed" });

  const svc = await q(`select * from services where id = $1 and salon_id = $2 and is_active = true`, [service_id, salon.id]);
  if (!svc[0]) return res.status(400).json({ error: "INVALID_SERVICE", message: "Service not available" });

  try {
    const inserted = await q(
      `insert into bookings (salon_id, service_id, service_name, customer_name, customer_phone, notes, date, time_slot, status)
       values ($1,$2,$3,$4,$5,$6,$7,$8,'pending') returning *`,
      [salon.id, svc[0].id, svc[0].name, String(customer_name).trim(), phone, String(notes || ""), date, time_slot]
    );
    res.json({ booking: inserted[0] });
  } catch (e) {
    if (String(e.message).includes("bookings_active_slot_unique"))
      return res.status(409).json({ error: "SLOT_TAKEN", message: "That slot was just booked. Please pick another." });
    throw e;
  }
}));

// ---------- OWNER ----------
app.get("/api/owner/me", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  const rows = await q(`select * from salons where id = $1`, [user.salon_id]);
  if (!rows[0]) return res.status(404).json({ error: "NOT_FOUND", message: "Salon not found" });
  const kd = karachiNow().date;
  const weekStart = addDays(kd, -6);
  const stats = {
    today: (await q(`select count(*)::int c from bookings where salon_id=$1 and date=$2 and status<>'cancelled'`, [user.salon_id, kd]))[0].c,
    week: (await q(`select count(*)::int c from bookings where salon_id=$1 and date between $2 and $3 and status<>'cancelled'`, [user.salon_id, weekStart, kd]))[0].c,
    pending: (await q(`select count(*)::int c from bookings where salon_id=$1 and status='pending'`, [user.salon_id]))[0].c,
  };
  res.json({ salon: salonShape(rows[0]), stats, today: kd });
}));

app.get("/api/owner/bookings", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  const { date, status, search, scope } = req.query;
  const kd = karachiNow().date;
  let sql = `select * from bookings where salon_id = $1`;
  const params = [user.salon_id];
  if (scope === "today" || date === "today") { sql += ` and date = $2`; params.push(kd); }
  else if (date && date !== "all") { sql += ` and date = $2`; params.push(date); }
  if (status && status !== "all") { params.push(status); sql += ` and status = $${params.length}`; }
  if (search) { params.push(`%${search}%`); sql += ` and (customer_name ilike $${params.length} or customer_phone ilike $${params.length} or service_name ilike $${params.length})`; }
  sql += ` order by date asc, time_slot asc`;
  res.json({ bookings: (await q(sql, params)) });
}));

app.patch("/api/owner/bookings/:id", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  const { status } = req.body || {};
  if (!["pending", "confirmed", "cancelled", "done"].includes(status))
    return res.status(400).json({ error: "BAD_STATUS", message: "Invalid status" });
  const rows = await q(`update bookings set status = $1 where id = $2 and salon_id = $3 returning *`, [status, req.params.id, user.salon_id]);
  if (!rows[0]) return res.status(404).json({ error: "NOT_FOUND", message: "Booking not found" });
  res.json({ booking: rows[0] });
}));

app.get("/api/owner/services", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  res.json({ services: await q(`select * from services where salon_id = $1 order by created_at asc`, [user.salon_id]) });
}));

app.post("/api/owner/services", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  const { name, price_pkr, duration_mins, category } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: "INVALID", message: "Service name required" });
  if (!Number.isInteger(price_pkr) || price_pkr < 0) return res.status(400).json({ error: "INVALID", message: "Price must be 0 or more" });
  if (!Number.isInteger(duration_mins) || duration_mins <= 0) return res.status(400).json({ error: "INVALID", message: "Duration must be positive" });
  if (!CATEGORIES.includes(category)) return res.status(400).json({ error: "INVALID", message: "Invalid category" });
  const rows = await q(
    `insert into services (salon_id, name, price_pkr, duration_mins, category) values ($1,$2,$3,$4,$5) returning *`,
    [user.salon_id, String(name).trim(), price_pkr, duration_mins, category]
  );
  res.json({ service: rows[0] });
}));

app.patch("/api/owner/services/:id", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  const patch = req.body || {};
  const fields = [];
  const params = [];
  for (const key of ["name", "price_pkr", "duration_mins", "category", "is_active"]) {
    if (key in patch) { params.push(patch[key]); fields.push(`${key} = $${params.length}`); }
  }
  if (!fields.length) return res.status(400).json({ error: "INVALID", message: "Nothing to update" });
  params.push(user.salon_id, req.params.id);
  const rows = await q(
    `update services set ${fields.join(", ")} where salon_id = $${params.length - 1} and id = $${params.length} returning *`,
    params
  );
  if (!rows[0]) return res.status(404).json({ error: "NOT_FOUND", message: "Service not found" });
  res.json({ service: rows[0] });
}));

app.delete("/api/owner/services/:id", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  await q(`delete from services where id = $1 and salon_id = $2`, [req.params.id, user.salon_id]);
  res.json({ ok: true });
}));

app.patch("/api/owner/salon", ah(async (req, res) => {
  const user = await requireOwner(req, res);
  if (!user) return;
  const patch = req.body || {};
  const allowed = ["name", "area", "address", "whatsapp_number", "phone", "accent_color", "open_time", "close_time", "closed_today"];
  const fields = [];
  const params = [];
  for (const key of allowed) if (key in patch) { params.push(patch[key]); fields.push(`${key} = $${params.length}`); }
  if ("off_days" in patch) {
    const days = Array.isArray(patch.off_days) ? patch.off_days : [];
    if (days.some((d) => !WEEKDAYS.includes(d.slice(0, 3)))) return res.status(400).json({ error: "INVALID", message: "Bad off days" });
    params.push(days); fields.push(`off_days = $${params.length}`);
  }
  if (!fields.length) return res.status(400).json({ error: "INVALID", message: "Nothing to update" });
  params.push(user.salon_id);
  const rows = await q(`update salons set ${fields.join(", ")} where id = $${params.length} returning *`, params);
  res.json({ salon: salonShape(rows[0]) });
}));

// ---------- ADMIN ----------
app.get("/api/admin/stats", ah(async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  const kd = karachiNow();
  const monthPrefix = kd.date.slice(0, 7);
  const total = (await q(`select count(*)::int c from salons`))[0].c;
  const active = (await q(`select count(*)::int c from salons where is_active`))[0].c;
  const paidActive = (await q(`select count(*)::int c from salons where is_active and is_paid`))[0].c;
  const monthBookings = (await q(`select count(*)::int c from bookings where to_char(date,'YYYY-MM') = $1`, [monthPrefix]))[0].c;
  const byDay = await q(
    `select to_char(date,'YYYY-MM-DD') d, count(*)::int c from bookings
     where date > $1 and date <= $2 group by date order by date`,
    [addDays(kd.date, -14), kd.date]
  );
  const dayMap = Object.fromEntries(byDay.map((r) => [r.d, r.c]));
  const trend = [];
  for (let i = 13; i >= 0; i--) { const d = addDays(kd.date, -i); trend.push({ date: d, count: dayMap[d] || 0 }); }
  const top = await q(
    `select s.name, count(*)::int c from bookings b join salons s on s.id = b.salon_id
     where to_char(b.date,'YYYY-MM') = $1 and b.status <> 'cancelled' group by s.name order by c desc limit 5`,
    [monthPrefix]
  );
  res.json({
    totalSalons: total, activeSalons: active, paidActiveSalons: paidActive,
    bookingsThisMonth: monthBookings, monthlyRevenue: paidActive * 7000,
    bookingsTrend: trend, topSalons: top,
  });
}));

app.get("/api/admin/salons", ah(async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  const monthPrefix = karachiNow().date.slice(0, 7);
  const rows = await q(`select * from salons order by created_at asc`);
  const counts = await q(
    `select salon_id, count(*)::int c from bookings where to_char(date,'YYYY-MM') = $1 group by salon_id`,
    [monthPrefix]
  );
  const cmap = Object.fromEntries(counts.map((r) => [r.salon_id, r.c]));
  res.json({ salons: rows.map((s) => ({ ...salonShape(s), bookings_this_month: cmap[s.id] || 0 })) });
}));

app.post("/api/admin/salons", ah(async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  const { name, slug, area, address, whatsapp_number, phone, accent_color, photo_color, services } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: "INVALID", message: "Name required" });
  const finalSlug = slugify(slug || name);
  if (!finalSlug) return res.status(400).json({ error: "INVALID", message: "Slug required" });
  if (!AREAS.includes(area)) return res.status(400).json({ error: "INVALID", message: "Pick an area" });
  const exists = await q(`select 1 from salons where slug = $1`, [finalSlug]);
  if (exists[0]) return res.status(409).json({ error: "SLUG_TAKEN", message: "That link is taken — try another slug" });
  if (!normPhone(whatsapp_number)) return res.status(400).json({ error: "INVALID", message: "WhatsApp must be 11 digits starting 03" });
  const svc = Array.isArray(services) ? services.filter((s) => s && String(s.name || "").trim()) : [];
  if (svc.length === 0) return res.status(400).json({ error: "INVALID", message: "Add at least one service" });
  for (const s of svc) {
    if (!CATEGORIES.includes(s.category)) return res.status(400).json({ error: "INVALID", message: `Category for "${s.name}" is invalid` });
    if (!Number.isInteger(Number(s.price_pkr)) || Number(s.price_pkr) < 0) return res.status(400).json({ error: "INVALID", message: `Price for "${s.name}" invalid` });
    if (!Number.isInteger(Number(s.duration_mins)) || Number(s.duration_mins) <= 0) return res.status(400).json({ error: "INVALID", message: `Duration for "${s.name}" invalid` });
  }
  const kd = karachiNow().date;
  const nextMonth1 = addDays(kd.slice(0, 8) + "01", 31).slice(0, 8) + "01";
  const rows = await q(
    `insert into salons (slug, name, area, address, phone, whatsapp_number, photo_color, accent_color, is_active, is_paid, paid_until)
     values ($1,$2,$3,$4,$5,$6,$7,$8,true,true,$9) returning *`,
    [finalSlug, String(name).trim(), area, String(address || ""), phone ? normPhone(phone) || "" : "", normPhone(whatsapp_number), photo_color || "#034102", accent_color || "#FF5400", nextMonth1]
  );
  for (const s of svc) {
    await q(`insert into services (salon_id, name, price_pkr, duration_mins, category) values ($1,$2,$3,$4,$5)`,
      [rows[0].id, String(s.name).trim(), Number(s.price_pkr), Number(s.duration_mins), s.category]);
  }
  await q(`insert into admin_logs (admin_action, salon_id, note) values ('add_salon', $1, $2)`,
    [rows[0].id, `Added ${rows[0].name} — setup fee 10,000 PKR (one-time), monthly 7,000 PKR`]);
  res.json({ salon: salonShape(rows[0]) });
}));

app.patch("/api/admin/salons/:id", ah(async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  const patch = req.body || {};
  const rows0 = await q(`select * from salons where id = $1`, [req.params.id]);
  if (!rows0[0]) return res.status(404).json({ error: "NOT_FOUND", message: "Salon not found" });

  if (typeof patch.is_active === "boolean" && patch.is_active !== rows0[0].is_active) {
    await q(`update salons set is_active = $1 where id = $2`, [patch.is_active, req.params.id]);
    await q(`insert into admin_logs (admin_action, salon_id, note) values ($1, $2, $3)`,
      [patch.is_active ? "resume" : "pause", req.params.id, patch.is_active ? "Salon resumed — booking open" : "Salon paused — booking blocked"]);
  }
  if (typeof patch.is_paid === "boolean" && patch.is_paid !== rows0[0].is_paid) {
    if (patch.is_paid) {
      const kd = karachiNow().date;
      const nextMonth1 = addDays(kd.slice(0, 8) + "01", 31).slice(0, 8) + "01";
      await q(`update salons set is_paid = true, paid_until = $1 where id = $2`, [nextMonth1, req.params.id]);
      await q(`insert into admin_logs (admin_action, salon_id, note) values ('mark_paid', $1, $2)`,
        [req.params.id, `Paid until ${nextMonth1} — screenshot verified on WhatsApp (JazzCash/Easypaisa/Bank)`]);
    } else {
      await q(`update salons set is_paid = false where id = $1`, [req.params.id]);
      await q(`insert into admin_logs (admin_action, salon_id, note) values ('mark_unpaid', $1, 'Marked unpaid')`, [req.params.id]);
    }
  }
  const allowed = ["name", "area", "address", "phone", "whatsapp_number", "accent_color", "slug"];
  const fields = [];
  const params = [];
  for (const key of allowed) {
    if (key in patch) {
      let v = patch[key];
      if (key === "slug") { v = slugify(v); if (!v) continue; const dup = await q(`select 1 from salons where slug = $1 and id <> $2`, [v, req.params.id]); if (dup[0]) return res.status(409).json({ error: "SLUG_TAKEN", message: "Slug already in use" }); }
      if (key === "whatsapp_number" && v) { const n = normPhone(v); if (!n) return res.status(400).json({ error: "INVALID", message: "WhatsApp must be 11 digits starting 03" }); v = n; }
      params.push(v); fields.push(`${key} = $${params.length}`);
    }
  }
  if (fields.length) {
    params.push(req.params.id);
    await q(`update salons set ${fields.join(", ")} where id = $${params.length}`, params);
    await q(`insert into admin_logs (admin_action, salon_id, note) values ('edit_salon', $1, 'Details updated')`, [req.params.id]);
  }
  const rows = await q(`select * from salons where id = $1`, [req.params.id]);
  res.json({ salon: salonShape(rows[0]) });
}));

app.delete("/api/admin/salons/:id", ah(async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  const rows = await q(`select name from salons where id = $1`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "NOT_FOUND", message: "Salon not found" });
  await q(`delete from salons where id = $1`, [req.params.id]);
  await q(`insert into admin_logs (admin_action, salon_id, note) values ('delete_salon', null, $1)`, [`Deleted salon ${rows[0].name}`]);
  res.json({ ok: true });
}));

app.get("/api/admin/bookings", ah(async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  const { salon_id } = req.query;
  let sql = `select b.*, s.name as salon_name, s.slug as salon_slug from bookings b join salons s on s.id = b.salon_id`;
  const params = [];
  if (salon_id) { params.push(salon_id); sql += ` where b.salon_id = $1`; }
  sql += ` order by b.created_at desc limit 100`;
  res.json({ bookings: await q(sql, params) });
}));

app.get("/api/admin/logs", ah(async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  res.json({ logs: await q(`select * from admin_logs order by created_at desc limit 30`) });
}));

const PORT = process.env.PORT || 8787;
boot()
  .then(() => app.listen(PORT, "0.0.0.0", () => console.log(`[api] listening on :${PORT}`)))
  .catch((e) => { console.error("[boot] failed", e); process.exit(1); });
