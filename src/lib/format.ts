import { humanDate } from "./time";

export function pkr(n: number): string {
  return `${Number(n).toLocaleString("en-US")} PKR`;
}

// "03284555527" | "0328-4555527" -> "923284555527"
export function waNumber(phone: string): string {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.startsWith("92")) return digits;
  return "92" + digits.replace(/^0+/, "");
}

export function waLink(phone: string, text: string): string {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
}

// display: 03xx-xxxxxxx
export function phoneDisplay(phone: string): string {
  const d = String(phone).replace(/\D/g, "");
  if (d.length === 11) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return phone;
}

// masks input as user types
export function phoneMask(raw: string): string {
  const d = String(raw).replace(/\D/g, "").slice(0, 11);
  return d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4)}` : d;
}

export function phoneValid(raw: string): boolean {
  return /^03\d{9}$/.test(String(raw).replace(/\D/g, ""));
}

// -------- WhatsApp message templates (V1 = wa.me deep links) --------
export function msgBookingRequest(salon: string, service: string, date: string, time: string, name: string, phone: string): string {
  return `Hi ${salon}, I want ${service} on ${humanDate(date)} at ${time}, Name: ${name}, Phone: ${phone}`;
}

export function msgBookingConfirmed(salon: string, service: string, date: string, time: string, name: string): string {
  return `Hi ${name}! Your booking at ${salon} is CONFIRMED. ${service} on ${humanDate(date)} at ${time}. See you! — BookKar`;
}

export function msgBookingCancelled(salon: string, service: string, date: string, time: string, name: string): string {
  return `Hi ${name}. Your ${salon} booking (${service} on ${humanDate(date)} at ${time}) has been cancelled. Book again anytime: — BookKar`;
}

export function msgServiceDone(salon: string, service: string, name: string): string {
  return `Hi ${name}! Your ${service} at ${salon} is done. Shukriya! — BookKar`;
}

export function slugify(s: string): string {
  return String(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
