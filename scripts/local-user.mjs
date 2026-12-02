#!/usr/bin/env node
// Create real accounts on the LOCAL dev server (PGlite) — replaces the old
// demo logins. Requires the server running (npm run server) and
// LOCAL_API_SECRET to match (.env.example default: bookkar-dev-secret).
//
//   node scripts/local-user.mjs add you@bookkar.pk strongpass123 admin
//   node scripts/local-user.mjs add owner@yoursalon.pk strongpass123 owner <salonId>
//
// In PRODUCTION (Supabase) do NOT use this — see DEPLOY.md: create users in
// Supabase Authentication → Users and link roles with two SQL statements.

const [cmd, email, password, role, salonId] = process.argv.slice(2);
const BASE = process.env.BASE_URL || "http://127.0.0.1:8787";
const SECRET = process.env.LOCAL_API_SECRET || "bookkar-dev-secret";

if (cmd !== "add" || !email || !password || !["admin", "owner"].includes(role)) {
  console.log("Usage: node scripts/local-user.mjs add <email> <password> <admin|owner> [salonId]");
  process.exit(1);
}

const res = await fetch(BASE + "/api/_bootstrap", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-bootstrap-secret": SECRET },
  body: JSON.stringify({ email, password, role, salonId: salonId || undefined }),
});
const json = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error("✗ failed:", json.message || res.status);
  process.exit(1);
}
console.log(`✓ ${json.user.email} (${json.user.role})${json.salonId ? " · salon " + json.salonId : ""} — login at ${BASE.replace("8787", "5173")}/login`);
