// Frontend smoke test — executes the full app module graph headlessly.
// Catches white-page bugs (module-load crashes) without a browser.
// Run: node scripts/smoke.mjs
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  logLevel: "error",
  appType: "custom",
});

try {
  const mod = await server.ssrLoadModule("/src/smoke-entry.ts");
  const m = mod.manifest;
  const checks = [
    [m.pages.length === 15 && m.pages.every((p) => typeof p === "function"), `all 15 pages/components import & are components (${m.pages.length})`],
    [typeof m.errorBoundary === "function", "ErrorBoundary present"],
    [m.dataApiOk, "dataApi wired"],
    [m.backendMode === "local", `backend mode = ${m.backendMode} (no Supabase crash without env vars)`],
    [m.slotsOk, "slot engine works"],
    [m.todayOk, "Asia/Karachi date works"],
    [m.formatOk, "PKR formatting works"],
    [m.waMsgOk, "WhatsApp template works"],
  ];
  let fail = 0;
  for (const [ok, label] of checks) {
    console.log(ok ? "  ✓" : "  ✗ FAIL:", label);
    if (!ok) fail++;
  }
  await server.close();
  if (fail) process.exit(1);
  console.log("SMOKE OK");
} catch (e) {
  console.error("SMOKE FAILED — module graph threw:\n", e?.message || e);
  await server.close();
  process.exit(1);
}
