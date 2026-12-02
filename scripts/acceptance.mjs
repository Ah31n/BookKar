// BookKar acceptance tests — run: node scripts/acceptance.mjs
// PRODUCTION-CLEAN: no demo data exists. The suite bootstraps its own
// fixtures (admin + owner + a fixture salon), verifies every acceptance
// criterion against them, then deletes the salon — leaving the DB empty again.
import { execSync } from "node:child_process";

const BASE = process.env.BASE_URL || "http://127.0.0.1:5173";
const SECRET = process.env.LOCAL_API_SECRET || "bookkar-dev-secret";
let pass = 0, fail = 0;
const ok = (cond, label) => {
  if (cond) { pass++; console.log("  ✓", label); }
  else { fail++; console.log("  ✗ FAIL:", label); }
};

async function api(path, { method = "GET", body, token, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(headers || {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, ...json };
}

// local time helpers (mirror src/lib/time.ts)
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

const now = karachiNow();
const today = now.date;
const tomorrow = addDays(today, 1);

async function freeSlot(salonId, date) {
  const info = await api(`/api/salons/${salonId}/slots?date=${date}`);
  if (info.closed || info.off_day) return null;
  return info.slots.find((s) => !info.booked.includes(s) && (date !== today || labelToMinutes(s) * 60 > now.secs)) || null;
}

// ============ 0. App serves ============
console.log("\n[0] App serves");
const html = await (await fetch(BASE + "/")).text();
ok(html.includes("BookKar") && html.includes('id="root"'), "Landing HTML renders with BookKar root");

// ============ 1. Production-clean start ============
console.log("\n[1] Clean start — zero demo data");
const demoLogin1 = await api("/api/auth/login", { method: "POST", body: { email: "glow@bookkar.pk", password: "demo1234" } });
ok(demoLogin1.status === 401, "Demo owner login glow@bookkar.pk/demo1234 is DEAD (401)");
const demoLogin2 = await api("/api/auth/login", { method: "POST", body: { email: "admin@bookkar.pk", password: "demo1234" } });
ok(demoLogin2.status === 401, "Demo admin login admin@bookkar.pk/demo1234 is DEAD (401)");
for (const slug of ["glow-salon", "cutting-edge", "her-shelbys"]) {
  const r = await api(`/api/salons/slug/${slug}`);
  ok(r.status === 404, `Seed salon /s/${slug} does not exist (404)`);
}
const emptySalons = await api("/api/salons");
ok(emptySalons.salons?.length === 0, "Discover API returns ZERO salons (empty DB shows empty)");
const wrongSecret = await api("/api/_bootstrap", { method: "POST", headers: { "x-bootstrap-secret": "nope" }, body: {} });
ok(wrongSecret.status === 403, "Bootstrap endpoint rejects wrong secret");

// ============ 2. Bootstrap real fixture accounts ============
console.log("\n[2] Bootstrap (operator-created accounts, like production)");
const bs = await api("/api/_bootstrap", {
  method: "POST",
  headers: { "x-bootstrap-secret": SECRET },
  body: { email: "qa-admin@fixture.test", password: "qa-pass-123", role: "admin" },
});
ok(bs.ok && bs.user.role === "admin", "Admin account created via bootstrap");
const adminLogin = await api("/api/auth/login", { method: "POST", body: { email: "qa-admin@fixture.test", password: "qa-pass-123" } });
ok(adminLogin.session?.role === "admin", "Admin login works");
const adminToken = adminLogin.token;
const bsOwnerEmpty = await api("/api/_bootstrap", {
  method: "POST",
  headers: { "x-bootstrap-secret": SECRET },
  body: { email: "qa-bare@fixture.test", password: "qa-pass-123", role: "owner" },
});
ok(bsOwnerEmpty.ok && !bsOwnerEmpty.salonId, "Owner account created WITHOUT salon");
const bareLogin = await api("/api/auth/login", { method: "POST", body: { email: "qa-bare@fixture.test", password: "qa-pass-123" } });
ok(bareLogin.session?.role === "owner" && bareLogin.session?.salonId === null, "Bare owner logs in with no salon");
const bareMe = await api("/api/owner/me", { token: bareLogin.token });
ok(bareMe.status === 403 && /No salon assigned yet/.test(bareMe.message), "Owner with no salon gets 'No salon assigned yet. Contact BookKar on WhatsApp.'");

// ============ 3. Admin creates the first real salon ============
console.log("\n[3] First real salon via Admin");
const stats0 = await api("/api/admin/stats", { token: adminToken });
ok(stats0.totalSalons === 0 && stats0.bookingsThisMonth === 0 && stats0.monthlyRevenue === 0, "Admin starts at 0 salons / 0 bookings / 0 revenue");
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
const discover = await api("/api/salons");
ok(discover.salons?.length === 1 && discover.salons[0].slug === "studio-9", "New salon appears in /salons (exactly 1)");
const newPage = await api("/api/salons/slug/studio-9");
ok(newPage.open === true && newPage.services.length === 3, "New salon booking page works (open, 3 services)");
const stats1 = await api("/api/admin/stats", { token: adminToken });
ok(stats1.totalSalons === 1 && stats1.activeSalons === 1 && stats1.monthlyRevenue === 7000, "Stats reflect the real salon (revenue 7,000 PKR)");

// ============ 4. Booking engine ============
console.log("\n[4] Booking engine");
const cut = newPage.services.find((s) => s.name === "Signature Cut");
const slotsInfo = await api(`/api/salons/${added.salon.id}/slots?date=${today}`);
ok(slotsInfo.slots.length >= 12 && slotsInfo.slots[0] === "10:00 AM", "Slot grid from 10:00 AM every 45 mins");
const freeToday = await freeSlot(added.salon.id, today);
const bookDate = freeToday ? today : tomorrow;
const bookSlot = freeToday || (await freeSlot(added.salon.id, tomorrow));
ok(!!bookSlot, `Found a bookable slot: ${bookDate} ${bookSlot}`);
const b1 = await api("/api/bookings", {
  method: "POST",
  body: { salon_id: added.salon.id, service_id: cut.id, date: bookDate, time_slot: bookSlot, customer_name: "Test Customer", customer_phone: "0300-1234567", notes: "acceptance test" },
});
ok(b1.booking?.status === "pending", "Customer booking saved as pending");
const b2 = await api("/api/bookings", {
  method: "POST",
  body: { salon_id: added.salon.id, service_id: cut.id, date: bookDate, time_slot: bookSlot, customer_name: "Dup", customer_phone: "0300-1234567" },
});
ok(b2.error === "SLOT_TAKEN" && b2.status === 409, "Booking the same slot twice is BLOCKED (409 SLOT_TAKEN)");
const badPhone = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: tomorrow, time_slot: "10:00 AM", customer_name: "X", customer_phone: "03001234" } });
ok(badPhone.error === "INVALID_PHONE", "Phone must be 11 digits starting 03 → rejected");
const pastDate = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: addDays(today, -1), time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
ok(pastDate.error === "INVALID_DATE", "Past date rejected");
const farDate = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: addDays(today, 8), time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
ok(farDate.error === "INVALID_DATE", "More than 7 days ahead rejected");
if (now.secs > labelToMinutes("10:00 AM") * 60) {
  const pastTime = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: today, time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
  ok(pastTime.error === "PAST_TIME", "Past time today rejected");
}

// ============ 5. Owner dashboard ============
console.log("\n[5] Owner dashboard");
const bsOwner = await api("/api/_bootstrap", {
  method: "POST",
  headers: { "x-bootstrap-secret": SECRET },
  body: { email: "qa-owner@fixture.test", password: "qa-pass-123", role: "owner", salonId: added.salon.id },
});
ok(bsOwner.ok && bsOwner.salonId === added.salon.id, "Owner account linked to the real salon");
const ownerLogin = await api("/api/auth/login", { method: "POST", body: { email: "qa-owner@fixture.test", password: "qa-pass-123" } });
ok(ownerLogin.session?.role === "owner" && ownerLogin.session?.salonId === added.salon.id, "Owner login works");
const ownerToken = ownerLogin.token;
const ownerSees = await api("/api/owner/bookings?search=Test%20Customer", { token: ownerToken });
const mine = ownerSees.bookings?.find((b) => b.date === bookDate && b.customer_name === "Test Customer");
ok(!!mine, "Customer booking visible in Salon Owner dashboard");
const ownerMe = await api("/api/owner/me", { token: ownerToken });
ok(ownerMe.salon?.slug === "studio-9" && typeof ownerMe.stats?.today === "number", "Owner scoped to own salon only (own slug + stats)");
if (bookDate === today) {
  const todayView = await api("/api/owner/bookings?scope=today", { token: ownerToken });
  ok(todayView.bookings.some((b) => b.id === b1.booking.id), "Booking appears in TODAY view (same-day booking)");
}
const upd = await api(`/api/owner/bookings/${b1.booking.id}`, { method: "PATCH", body: { status: "confirmed" }, token: ownerToken });
ok(upd.booking?.status === "confirmed", "Owner confirms booking");
const done = await api(`/api/owner/bookings/${b1.booking.id}`, { method: "PATCH", body: { status: "done" }, token: ownerToken });
ok(done.booking?.status === "done", "Owner marks done (slot stays blocked)");
const rebookDone = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: bookDate, time_slot: bookSlot, customer_name: "X2", customer_phone: "0300-1234567" } });
ok(rebookDone.error === "SLOT_TAKEN", "Done slot stays blocked for the day");
const slot3 = await freeSlot(added.salon.id, tomorrow);
const b3 = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: tomorrow, time_slot: slot3, customer_name: "Cancel Me", customer_phone: "0345-9998887" } });
const canc = await api(`/api/owner/bookings/${b3.booking?.id}`, { method: "PATCH", body: { status: "cancelled" }, token: ownerToken });
ok(canc.booking?.status === "cancelled", "Owner cancels booking");
const rebook = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: tomorrow, time_slot: slot3, customer_name: "Rebooked", customer_phone: "0321-4445556" } });
ok(!!rebook.booking, "Cancelled slot is FREE and rebookable");
await api(`/api/owner/bookings/${rebook.booking?.id}`, { method: "PATCH", body: { status: "cancelled" }, token: ownerToken });

// price change reflects instantly
const priceUpd = await api(`/api/owner/services/${cut.id}`, { method: "PATCH", body: { price_pkr: 2999 }, token: ownerToken });
ok(priceUpd.service?.price_pkr === 2999, "Owner edits price inline → 2,999");
const slug2 = await api("/api/salons/slug/studio-9");
ok(slug2.services.find((s) => s.id === cut.id)?.price_pkr === 2999, "Public page shows new price instantly");
await api(`/api/owner/services/${cut.id}`, { method: "PATCH", body: { price_pkr: 2000 }, token: ownerToken });
const newSvc = await api("/api/owner/services", { method: "POST", body: { name: "Test Threading", price_pkr: 500, duration_mins: 20, category: "Facial" }, token: ownerToken });
ok(!!newSvc.service, "Owner adds service");
await api(`/api/owner/services/${newSvc.service.id}`, { method: "DELETE", token: ownerToken });
const closedSlots = await (async () => {
  await api("/api/owner/salon", { method: "PATCH", body: { closed_today: true }, token: ownerToken });
  const r = await api(`/api/salons/${added.salon.id}/slots?date=${today}`);
  await api("/api/owner/salon", { method: "PATCH", body: { closed_today: false }, token: ownerToken });
  return r;
})();
ok(closedSlots.closed === true, "Owner 'closed today' toggle blocks today");
const offSlots = await (async () => {
  await api("/api/owner/salon", { method: "PATCH", body: { off_days: ["Tue"] }, token: ownerToken });
  const r = await api(`/api/salons/${added.salon.id}/slots?date=${tomorrow}`);
  await api("/api/owner/salon", { method: "PATCH", body: { off_days: [] }, token: ownerToken });
  return r;
})();
const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(tomorrow + "T12:00:00Z").getUTCDay()];
ok(offSlots.off_day === (wd === "Tue"), "Off days respected on public page");

// ============ 6. Admin operations ============
console.log("\n[6] Admin operations");
const forbidden = await api("/api/admin/stats", { token: ownerToken });
ok(forbidden.status === 403, "No salon owner can see Admin endpoints (403)");
const unauth = await api("/api/owner/me");
ok(unauth.status === 401, "Anonymous cannot access owner endpoints (401)");

// pause blocks booking on public page
await api(`/api/admin/salons/${added.salon.id}`, { method: "PATCH", body: { is_active: false }, token: adminToken });
const pausedPage = await api("/api/salons/slug/studio-9");
ok(pausedPage.open === false && pausedPage.salon.is_active === false, "Admin pause → public page shows Bookings Paused (open=false)");
const pausedBooking = await api("/api/bookings", { method: "POST", body: { salon_id: added.salon.id, service_id: cut.id, date: tomorrow, time_slot: "10:00 AM", customer_name: "X", customer_phone: "0300-1234567" } });
ok(pausedBooking.error === "PAUSED", "Booking on paused salon is BLOCKED");
const discover2 = await api("/api/salons");
ok(!discover2.salons.some((s) => s.slug === "studio-9"), "Paused salon hidden from /salons discover");
await api(`/api/admin/salons/${added.salon.id}`, { method: "PATCH", body: { is_active: true }, token: adminToken });

// mark paid / unpaid
await api(`/api/admin/salons/${added.salon.id}`, { method: "PATCH", body: { is_paid: false }, token: adminToken });
const logs1 = await api("/api/admin/logs", { token: adminToken });
ok(logs1.logs.some((l) => l.admin_action === "mark_unpaid"), "Mark Unpaid logged");
await api(`/api/admin/salons/${added.salon.id}`, { method: "PATCH", body: { is_paid: true }, token: adminToken });
const logs2 = await api("/api/admin/logs", { token: adminToken });
const expectedUntil = addDays(today.slice(0, 8) + "01", 31).slice(0, 8) + "01";
ok(logs2.logs.some((l) => l.admin_action === "mark_paid" && l.note?.includes(expectedUntil)), `Mark Paid sets paid_until = 1st of next month (${expectedUntil})`);
const salonAfter = await api("/api/salons/slug/studio-9");
ok(salonAfter.salon.is_paid === true && salonAfter.salon.paid_until === expectedUntil, "Paid Until updated + Overdue cleared (open=true again)");
const adminBookings = await api("/api/admin/bookings", { token: adminToken });
ok(adminBookings.bookings?.some((b) => b.salon_name === "Studio 9 Salon"), "Bookings overview shows bookings across salons");
const dupSlug = await api("/api/admin/salons", { method: "POST", token: adminToken, body: { name: "Copycat", slug: "studio-9", area: "Gulberg", whatsapp_number: "0300-1112223", services: [{ name: "X", price_pkr: 100, duration_mins: 30, category: "Hair" }] } });
ok(dupSlug.error === "SLUG_TAKEN", "Duplicate slug rejected");

// ============ 7. Cleanup — back to empty ============
console.log("\n[7] Cleanup — DB empty again");
const del = await api(`/api/admin/salons/${added.salon.id}`, { method: "DELETE", token: adminToken });
ok(del.ok, "Fixture salon deleted");
for (const nm of ["Test Customer", "Cancel Me", "Rebooked"]) {
  const r = await api(`/api/owner/bookings?search=${encodeURIComponent(nm)}`, { token: bareLogin.token }).catch(() => ({ bookings: [] }));
  for (const b of r.bookings || []) {
    if (b.status !== "cancelled") await api(`/api/owner/bookings/${b.id}`, { method: "PATCH", body: { status: "cancelled" }, token: ownerToken });
  }
}
const finalSalons = await api("/api/salons");
ok(finalSalons.salons.length === 0, "Discover API back to ZERO salons — app shows empty, not fake data");

// ============ 8. Hygiene ============
console.log("\n[8] Hygiene");
let lorem = "";
try { lorem = execSync(`grep -ri "lorem\\|ipsum\\|TODO:\\|FIXME" src server --include="*.ts*" --include="*.mjs" --include="*.css" || true`).toString(); } catch {}
ok(lorem.trim() === "", "No lorem ipsum / TODO / FIXME anywhere");

console.log(`\n======== ${pass} passed, ${fail} failed ========`);
process.exit(fail ? 1 : 0);
