// Asia/Karachi time helpers — single source of truth for dates & slots.
// Mirrors server/index.mjs exactly.

export const TZ = "Asia/Karachi";
export const SLOT_STEP = 45;
// hour dropdown options for opening/closing pickers (owner settings + admin forms)
export const HOUR_OPTS = Array.from({ length: 18 }, (_, i) => minutesToLabel((6 + i) * 60)); // 06:00 AM → 11:00 PM
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAYS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const AREAS = ["DHA Phase 5", "DHA Phase 6", "Johar Town", "Bahria Town", "Gulberg"];
export const CATEGORIES = ["Hair", "Facial", "Makeup", "Nails"] as const;
export type Category = (typeof CATEGORIES)[number];

export function karachiNow(): { date: string; secs: number } {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now); // YYYY-MM-DD
  const t = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).format(now); // HH:MM:SS
  const [h, m, s] = t.split(":").map(Number);
  return { date, secs: h * 3600 + m * 60 + s };
}

export function todayK(): string {
  return karachiNow().date;
}

export function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function weekday(dateStr: string): number {
  return new Date(dateStr + "T12:00:00Z").getUTCDay();
}

export function minutesToLabel(mins: number): string {
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
}

export function labelToMinutes(label: string): number | null {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(label).trim());
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[2]);
}

export function parseOpen(label: string): number | null {
  return labelToMinutes(label);
}

// Slot grid: every 45 mins from open until (and including) the last slot that
// still fits before close. Defaults 10:00 AM → 08:00 PM.
export function slotsFor(openLabel: string, closeLabel: string): string[] {
  const open = parseOpen(openLabel) ?? 600;
  const close = parseOpen(closeLabel) ?? 1200;
  const out: string[] = [];
  for (let t = open; t + SLOT_STEP <= close; t += SLOT_STEP) out.push(minutesToLabel(t));
  return out;
}

// human date: "Mon, 8 Dec"
export function humanDate(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00Z");
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  }).format(d);
}

export function longDate(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00Z");
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(d);
}

export function dayName(dateStr: string, short = true): string {
  return WEEKDAYS[weekday(dateStr)].replace(WEEKDAYS[weekday(dateStr)], short ? WEEKDAYS[weekday(dateStr)] : WEEKDAYS_FULL[weekday(dateStr)]);
}

export function relativeDay(dateStr: string): string {
  const t = todayK();
  if (dateStr === t) return "Today";
  if (dateStr === addDays(t, 1)) return "Tomorrow";
  return WEEKDAYS[weekday(dateStr)];
}
