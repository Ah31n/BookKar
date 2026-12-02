// BookKar acceptance tests — run: node scripts/acceptance.mjs
// Exercises all 8 acceptance criteria through the running app (vite proxy → API).
// local copies of the time helpers (mirror src/lib/time.ts)
const TZ = "Asia/Karachi";
function karachiNow() {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const t = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date());
  const [h, m, s] = t.split(":").map(Number);
  return { date, secs: h * 3600 + m * 60 + s };
}
function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function labelToMinutes(label) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(label).trim());
  if (!m) return 0;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[2]);
}

const BASE = process.env.BASE_URL || "http://127.0.0.1:5173";
let pass = 0, fail = 0;
const ok = (cond, label) => {
  if (cond) { pass++; console.log("  ✓", label); }
  else { fail++; console.log("  ✗ FAIL:", label); }
};

async function api(path, { method = "GET", body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, ...json };
}

const now = karachiNow();
const today = now.date;
const tomorrow = addDays(today, 1);

// ============ 0. App serves ============
console.log("\n[0] App serves");
const html = await (await fetch(BASE + "/")).text();
ok(html.includes("BookKar") && html.includes('id="root"'), "Landing HTML renders with BookKar root");

// ============ 1. Demo data on first load ============
console.log("\n[1] Demo data");
const salons1 = await api("/api/salons");
ok(salons1.salons?.length === 3, "3 demo salons live");
const glow = salons1.salons.find((s) => s.slug === "glow-salon");
ok(glow?.whatsapp_number === "0328-4555527" && glow.area === "DHA Phase 5", "Glow Salon demo correct (DHA Phase 5, WhatsApp 0328-4555527)");
const slug1 = await api("/api/salons/slug/glow-salon");
ok(slug1.salon?.name === "Glow Salon" && slug1.services.length === 3, "Glow Salon page: 3 services");
ok(slug1.services.some((s) => s.name === "Women Haircut" && s.price_pkr === 2500 && s.duration_mins === 45 && s.category === "Hair"), "Women Haircut 2500 PKR / 45 mins / Hair");
const cutting = salons1.salons.find((s) => s.slug === "cutting-edge");
ok(cutting && cutting.area === "Johar Town", "Cutting Edge — Johar Town");
const her = salons1.salons.find((s) => s.slug === "her-shelbys");
ok(her && her.services_count === 3, "HER by Shelby's Style with 3 services");

// ============ 2. Booking engine basics ============
console.log("\n[2] Booking engine");
const slotsInfo = await api(`/api/salons/${glow.id}/slots?date=${today}`);
ok(slotsInfo.slots.length >= 12 && slotsInfo.slots[0] === "10:00 AM", "Slot grid from 10:00 AM every 45 mins");
ok(["11:30 AM", "01:45 PM", "03:15 PM"].every((s) => slotsInfo.booked.includes(s)), "3 seed bookings today (2 confirmed, 1 pending) are locked");

const haircut = slug1.services.find((s) => s.name === "Women Haircut");

// find the first bookable slot on a date (skips booked + past slots)
async function freeSlot(salonId, date) {
  const info = await api(`/api/salons/${salonId}/slots?date=${date}`);
  if (info.closed || info.off_day) return null;
  return (
    info.slots.find((s) => !info.booked.includes(s) && (date !== today || labelToMinutes(s) * 60 > now.secs)) || null
  );
}

const freeToday = await freeSlot(glow.id, today);
const bookDate = freeToday ? today : tomorrow;
const bookSlot = freeToday || (await freeSlot(glow.id, tomorrow));
ok(!!bookSlot, `Found a bookable slot: ${bookDate} ${bookSlot}`);
const b1 = await api("/api/bookings", {
  method: "POST",
  body: {
    salon_id: glow.id, service_id: haircut.id, date: bookDate, time_slot: bookSlot,
    customer_name: "Test Customer", customer_phone: "0300-1234567", notes: "acceptance test",
  },
});
ok(b1.booking?.status === "pending", `Customer booking saved as pending (${bookDate} ${bookSlot})`);

// same slot twice → blocked
const b2 = await api("/api/bookings", {
  method: "POST",
  body: { salon_id: glow.id, service_id: haircut.id, date: bookDate, time_slot: bookSlot, customer_name: "Dup", customer_phone: "0300-1234567" },
});
ok(b2.error === "SLOT_TAKEN" && b2.status === 409, "Booking the same slot twice is BLOCKED (409 SLOT_TAKEN)");

// validation rules
const badPhone = await api("/api/bookings", { method: "POST", body: { salon_id: glow.id, service_id: haircut.id, date: tomorrow, time_slot: "10:00 AM", customer_name: "X", customer_phone: "03001234" } });
ok(badPhone.error === "INVALID_PHONE", "Phone must be 11 digits starting 03 → rejected");
const pastDate = await api("/api/bookings", { method: "POST", body: { salon_id: glow.id, service_id: haircut.id, date: addDays(today, -1), time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
ok(pastDate.error === "INVALID_DATE", "Past date rejected");
const farDate = await api("/api/bookings", { method: "POST", body: { salon_id: glow.id, service_id: haircut.id, date: addDays(today, 8), time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
ok(farDate.error === "INVALID_DATE", "More than 7 days ahead rejected");
if (now.secs > labelToMinutes("10:00 AM") * 60) {
  const pastTime = await api("/api/bookings", { method: "POST", body: { salon_id: glow.id, service_id: haircut.id, date: today, time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
  ok(pastTime.error === "PAST_TIME", "Past time today rejected");
}

// ============ 3. Owner sees it in Today view ============
console.log("\n[3] Owner dashboard");
const ownerLogin = await api("/api/auth/login", { method: "POST", body: { email: "glow@bookkar.pk", password: "demo1234" } });
ok(ownerLogin.session?.role === "owner" && ownerLogin.session?.salonId === glow.id, "Owner login glow@bookkar.pk / demo1234");
const ownerToken = ownerLogin.token;
const todayView = await api("/api/owner/bookings?scope=today", { token: ownerToken });
const ownerSees = await api("/api/owner/bookings?search=Test%20Customer", { token: ownerToken });
const mine = ownerSees.bookings?.find((b) => b.date === bookDate && b.customer_name === "Test Customer");
ok(!!mine, "Customer booking visible in Salon Owner dashboard");
if (bookDate === today) ok(todayView.bookings.some((b) => b.id === b1.booking.id), "Booking appears in the TODAY view (same-day booking)");
ok(todayView.bookings.length >= 3, "Seed bookings present in Today view");

// owner actions: confirm → done; and cancel frees slot
const upd = await api(`/api/owner/bookings/${b1.booking.id}`, { method: "PATCH", body: { status: "confirmed" }, token: ownerToken });
ok(upd.booking?.status === "confirmed", "Owner confirms booking");
const done = await api(`/api/owner/bookings/${b1.booking.id}`, { method: "PATCH", body: { status: "done" }, token: ownerToken });
ok(done.booking?.status === "done", "Owner marks done (slot stays blocked)");

// slot blocked for 'done' → try booking same slot again
const rebookDone = await api("/api/bookings", { method: "POST", body: { salon_id: glow.id, service_id: haircut.id, date: bookDate, time_slot: bookSlot, customer_name: "X2", customer_phone: "0300-1234567" } });
ok(rebookDone.error === "SLOT_TAKEN", "Done slot stays blocked for the day");

// cancel frees the slot (use a dynamically free slot so reruns never collide)
const slot3 = await freeSlot(glow.id, tomorrow);
const b3 = await api("/api/bookings", { method: "POST", body: { salon_id: glow.id, service_id: haircut.id, date: tomorrow, time_slot: slot3, customer_name: "Cancel Me", customer_phone: "0345-9998887" } });
const canc = await api(`/api/owner/bookings/${b3.booking?.id}`, { method: "PATCH", body: { status: "cancelled" }, token: ownerToken });
ok(canc.booking?.status === "cancelled", "Owner cancels booking");
const rebook = await api("/api/bookings", { method: "POST", body: { salon_id: glow.id, service_id: haircut.id, date: tomorrow, time_slot: slot3, customer_name: "Rebooked", customer_phone: "0321-4445556" } });
ok(!!rebook.booking, "Cancelled slot is FREE and rebookable");
await api(`/api/owner/bookings/${rebook.booking?.id}`, { method: "PATCH", body: { status: "cancelled" }, token: ownerToken });

// owner stats
const ownerMe = await api("/api/owner/me", { token: ownerToken });
ok(ownerMe.stats && typeof ownerMe.stats.today === "number", "Owner stats mini (today/week/pending)");

// ============ 4. Owner changes price → public page updates ============
console.log("\n[4] Price change reflects instantly");
const priceUpd = await api(`/api/owner/services/${haircut.id}`, { method: "PATCH", body: { price_pkr: 2999 }, token: ownerToken });
ok(priceUpd.service?.price_pkr === 2999, "Owner edits price inline → 2,999");
const slug2 = await api("/api/salons/slug/glow-salon");
ok(slug2.services.find((s) => s.id === haircut.id)?.price_pkr === 2999, "Public page shows new price instantly");
await api(`/api/owner/services/${haircut.id}`, { method: "PATCH", body: { price_pkr: 2500 }, token: ownerToken });

// services CRUD
const newSvc = await api("/api/owner/services", { method: "POST", body: { name: "Test Threading", price_pkr: 500, duration_mins: 20, category: "Facial" }, token: ownerToken });
ok(!!newSvc.service, "Owner adds service");
const delSvc = await api(`/api/owner/services/${newSvc.service.id}`, { method: "DELETE", token: ownerToken });
ok(delSvc.ok, "Owner deletes service");

// owner settings
const closed = await api("/api/owner/salon", { method: "PATCH", body: { closed_today: true }, token: ownerToken });
const closedSlots = await api(`/api/salons/${glow.id}/slots?date=${today}`);
ok(closedSlots.closed === true, "Owner 'closed today' toggle blocks today");
await api("/api/owner/salon", { method: "PATCH", body: { closed_today: false }, token: ownerToken });
const offDay = await api("/api/owner/salon", { method: "PATCH", body: { off_days: ["Tue"] }, token: ownerToken });
const offSlots = await api(`/api/salons/${glow.id}/slots?date=${tomorrow}`);
ok(offSlots.off_day === (["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(tomorrow + "T12:00:00Z").getUTCDay()] === "Tue"), "Off days respected on public page");
await api("/api/owner/salon", { method: "PATCH", body: { off_days: [] }, token: ownerToken });

// ============ 5. Admin ============
console.log("\n[5] Admin control room");
const adminLogin = await api("/api/auth/login", { method: "POST", body: { email: "admin@bookkar.pk", password: "demo1234" } });
ok(adminLogin.session?.role === "admin", "Admin login admin@bookkar.pk / demo1234");
const adminToken = adminLogin.token;
const stats = await api("/api/admin/stats", { token: adminToken });
ok(stats.totalSalons === 3 && stats.activeSalons === 3, "Stats: Total 3, Active 3");
ok(stats.monthlyRevenue === 21000, "Monthly Revenue = 3 paid active × 7,000 = 21,000 PKR");

// owner cannot see admin, anon cannot see owner
const forbidden = await api("/api/admin/stats", { token: ownerToken });
ok(forbidden.status === 403, "No salon owner can see Admin endpoints (403)");
const unauth = await api("/api/owner/me");
ok(unauth.status === 401, "Anonymous cannot access owner endpoints (401)");

// pause blocks booking on public page
const pause = await api(`/api/admin/salons/${cutting.id}`, { method: "PATCH", body: { is_active: false }, token: adminToken });
const pausedPage = await api("/api/salons/slug/cutting-edge");
ok(pausedPage.open === false && pausedPage.salon.is_active === false, "Admin pause → public page shows Bookings Paused (open=false)");
const pausedBooking = await api("/api/bookings", { method: "POST", body: { salon_id: cutting.id, service_id: pausedPage.services[0]?.id, date: tomorrow, time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
ok(pausedBooking.error === "PAUSED", "Booking on paused salon is BLOCKED");
const discover = await api("/api/salons");
ok(!discover.salons.some((s) => s.slug === "cutting-edge"), "Paused salon hidden from /salons discover");
await api(`/api/admin/salons/${cutting.id}`, { method: "PATCH", body: { is_active: true }, token: adminToken });

// mark paid updates paid_until + logs
await api(`/api/admin/salons/${glow.id}`, { method: "PATCH", body: { is_paid: false }, token: adminToken });
const logs1 = await api("/api/admin/logs", { token: adminToken });
ok(logs1.logs.some((l) => l.admin_action === "mark_unpaid"), "Mark Unpaid logged");
const markPaid = await api(`/api/admin/salons/${glow.id}`, { method: "PATCH", body: { is_paid: true }, token: adminToken });
const logs2 = await api("/api/admin/logs", { token: adminToken });
const paidLog = logs2.logs.find((l) => l.admin_action === "mark_paid");
const expectedUntil = addDays(today.slice(0, 8) + "01", 31).slice(0, 8) + "01";
ok(paidLog?.note?.includes(expectedUntil), `Mark Paid sets paid_until = 1st of next month (${expectedUntil})`);
const glowAfter = await api("/api/salons/slug/glow-salon");
ok(glowAfter.salon.is_paid === true && glowAfter.salon.paid_until === expectedUntil, "Paid Until updated + Overdue cleared (open=true again)");

// add salon → appears in /salons + working booking page
const added = await api("/api/admin/salons", {
  method: "POST",
  token: adminToken,
  body: {
    name: "Studio 9 Salon", slug: "Studio 9!", area: "Gulberg", address: "9 Main Blvd, Gulberg",
    whatsapp_number: "0300-7654321", phone: "0300-7654321", accent_color: "#FF5400",
    services: [
      { name: "Signature Cut", price_pkr: 2000, duration_mins: 30, category: "Hair" },
      { name: "Detan Facial", price_pkr: 4500, duration_mins: 60, category: "Facial" },
      { name: "Gel Nails", price_pkr: 3500, duration_mins: 45, category: "Nails" },
    ],
  },
});
ok(added.salon?.slug === "studio-9", "Admin add salon: slug auto-generated 'studio-9'");
const discover2 = await api("/api/salons");
ok(discover2.salons.some((s) => s.slug === "studio-9" && s.services_count === 3), "New salon appears in /salons with 3 services");
const newPage = await api("/api/salons/slug/studio-9");
ok(newPage.open === true && newPage.services.length === 3, "New salon booking page works (open, 3 services)");
const bookNew = await api("/api/bookings", { method: "POST", body: { salon_id: newPage.salon.id, service_id: newPage.services[0].id, date: tomorrow, time_slot: "11:30 AM", customer_name: "New Salon Customer", customer_phone: "0308-2223334" } });
ok(!!bookNew.booking, "Customer can book on the new salon page");
const adminBookings = await api("/api/admin/bookings", { token: adminToken });
ok(adminBookings.bookings?.some((b) => b.salon_name === "Studio 9 Salon"), "Bookings overview shows bookings across all salons");

// duplicate slug rejected
const dupSlug = await api("/api/admin/salons", { method: "POST", token: adminToken, body: { name: "Copycat", slug: "glow-salon", area: "Gulberg", whatsapp_number: "0300-1112223", services: [{ name: "X", price_pkr: 100, duration_mins: 30, category: "Hair" }] } });
ok(dupSlug.error === "SLUG_TAKEN", "Duplicate slug rejected");

// cleanup: delete test salon + sweep any leftover test bookings (rerunnable)
const del = await api(`/api/admin/salons/${added.salon.id}`, { method: "DELETE", token: adminToken });
ok(del.ok, "Cleanup: test salon deleted");
for (const nm of ["Test Customer", "Cancel Me", "Rebooked"]) {
  const r = await api(`/api/owner/bookings?search=${encodeURIComponent(nm)}`, { token: ownerToken });
  for (const b of r.bookings || []) {
    if (b.status !== "cancelled") await api(`/api/owner/bookings/${b.id}`, { method: "PATCH", body: { status: "cancelled" }, token: ownerToken });
  }
}
const finalSalons = await api("/api/salons");
ok(finalSalons.salons.length === 3, "Back to 3 demo salons");

// ============ 6. No placeholder text ============
console.log("\n[6] Hygiene");
const { execSync } = await import("node:child_process");
let lorem = "";
try { lorem = execSync(`grep -ri "lorem\\|ipsum\\|TODO:\\|FIXME" src server --include="*.ts*" --include="*.mjs" --include="*.css" || true`).toString(); } catch {}
ok(lorem.trim() === "", "No lorem ipsum / TODO / FIXME anywhere");

console.log(`\n======== ${pass} passed, ${fail} failed ========`);
process.exit(fail ? 1 : 0);
