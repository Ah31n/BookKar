import { useEffect, useState } from "react";
import { Check, MessageCircle, Power } from "lucide-react";
import { Card, Input, Select, Label, Button, Skeleton } from "@/components/ui/core";
import { Switch } from "@/components/ui/switch";
import { FadeUp, Tape } from "@/components/bits";
import { useToast } from "@/components/Toast";
import { useOwner, ShareLinkCard } from "./OwnerLayout";
import { dataApi, type Salon } from "@/lib/data";
import { pkr, phoneMask, waLink } from "@/lib/format";
import { AREAS, minutesToLabel } from "@/lib/time";
import { bookKarWaLink } from "@/components/chrome";
import { cn } from "@/lib/utils";

const ACCENTS = [
  { hex: "#FF5400", name: "Orange-Red" },
  { hex: "#034102", name: "Deep Green" },
  { hex: "#D9FF3D", name: "Acid Lime" },
  { hex: "#FFC2D1", name: "Rose" },
  { hex: "#111111", name: "Ink" },
];

const DAY_OPTS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOUR_OPTS = Array.from({ length: 18 }, (_, i) => minutesToLabel((6 + i) * 60)); // 06:00 AM → 11:00 PM

export default function OwnerSettings() {
  const { salon, reload } = useOwner();
  const { toast } = useToast();
  const [form, setForm] = useState<Partial<Salon> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({ ...salon });
  }, [salon]);

  if (!form) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const set = (k: keyof Salon, v: unknown) => setForm((f) => ({ ...(f || {}), [k]: v }));

  const save = async () => {
    const openM = parseH(form.open_time);
    const closeM = parseH(form.close_time);
    if (openM !== null && closeM !== null && openM >= closeM) {
      toast("Close time must be after open time", "error");
      return;
    }
    const digits = String(form.whatsapp_number || "").replace(/\D/g, "");
    if (!/^03\d{9}$/.test(digits)) {
      toast("WhatsApp number must be 03xx-xxxxxxx", "error");
      return;
    }
    setSaving(true);
    try {
      await dataApi.updateOwnerSalon({
        name: form.name,
        area: form.area,
        address: form.address,
        whatsapp_number: digits,
        phone: form.phone,
        accent_color: form.accent_color,
        open_time: form.open_time,
        close_time: form.close_time,
        off_days: form.off_days || [],
      });
      await reload();
      toast("Saved ✓");
    } catch (e: any) {
      toast(e?.message || "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleClosedToday = async (v: boolean) => {
    try {
      await dataApi.updateOwnerSalon({ closed_today: v });
      await reload();
      toast(v ? "Closed for today ✓" : "Open for today ✓");
    } catch (e: any) {
      toast(e?.message || "Failed", "error");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <FadeUp>
        <h1 className="headline text-3xl md:text-4xl">Settings</h1>
        <p className="text-[13px] font-semibold text-ink/70">Everything here shows on your public page instantly.</p>
      </FadeUp>

      <FadeUp delay={0.03}>
        <ShareLinkCard />
      </FadeUp>

      <FadeUp delay={0.05}>
        <Card data-tour="tour-settings" className="p-5">
          <h2 className="font-display text-xl uppercase">Salon details</h2>
          <div className="mt-4 grid gap-4">
            <div>
              <Label htmlFor="st-name">Salon name</Label>
              <Input id="st-name" value={form.name || ""} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="st-area">Area</Label>
                <Select id="st-area" value={form.area || ""} onChange={(e) => set("area", e.target.value)}>
                  {AREAS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="st-accent">Accent color</Label>
                <div className="flex gap-2" role="radiogroup" aria-label="Accent color">
                  {ACCENTS.map((c, i) => (
                    <button
                      key={c.hex}
                      role="radio"
                      aria-checked={form.accent_color === c.hex}
                      aria-label={c.name}
                      onClick={() => set("accent_color", c.hex)}
                      className={cn(
                        "h-11 w-11 rounded-xl border-2 border-ink shadow-hardsm transition-transform active:scale-90",
                        ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "rotate-3"][i],
                        form.accent_color === c.hex && "ring-2 ring-ink ring-offset-2 ring-offset-white"
                      )}
                      style={{ background: c.hex }}
                    >
                      {form.accent_color === c.hex && <Check size={16} strokeWidth={4} className={c.hex === "#FF5400" || c.hex === "#034102" || c.hex === "#111111" ? "mx-auto text-white" : "mx-auto text-ink"} />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label htmlFor="st-address">Address</Label>
              <Input id="st-address" value={form.address || ""} onChange={(e) => set("address", e.target.value)} placeholder="Shop 12, Main Blvd, Lahore" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="st-wa">WhatsApp number</Label>
                <Input id="st-wa" className="num" inputMode="tel" placeholder="03xx-xxxxxxx" value={phoneMask(form.whatsapp_number || "")} onChange={(e) => set("whatsapp_number", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="st-phone">Phone</Label>
                <Input id="st-phone" className="num" inputMode="tel" placeholder="03xx-xxxxxxx" value={phoneMask(form.phone || "")} onChange={(e) => set("phone", e.target.value)} />
              </div>
            </div>
          </div>
        </Card>
      </FadeUp>

      <FadeUp delay={0.07}>
        <Card className="tilt-c p-5">
          <Tape className="tape-top" rot={-3} />
          <h2 className="font-display text-xl uppercase">Working hours</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="st-open">Open time</Label>
              <Select id="st-open" className="num" value={form.open_time || ""} onChange={(e) => set("open_time", e.target.value)}>
                {HOUR_OPTS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="st-close">Close time</Label>
              <Select id="st-close" className="num" value={form.close_time || ""} onChange={(e) => set("close_time", e.target.value)}>
                {HOUR_OPTS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="mt-4">
            <Label>Off days (band karne wale din)</Label>
            <div className="flex flex-wrap gap-2">
              {DAY_OPTS.map((d) => {
                const on = (form.off_days || []).includes(d);
                return (
                  <button
                    key={d}
                    onClick={() => set("off_days", on ? (form.off_days || []).filter((x) => x !== d) : [...(form.off_days || []), d])}
                    aria-pressed={on}
                    className={cn(
                      "min-h-[44px] min-w-[52px] rounded-xl border-2 border-ink px-3 py-1 text-[13px] font-extrabold uppercase transition-all active:scale-95",
                      on ? "bg-ink text-paper shadow-hardsm" : "bg-white hover:bg-paper"
                    )}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-5 flex rotate-[-0.75deg] items-center justify-between rounded-xl border-2 border-ink bg-softpink px-4 py-3 sticker-cut">
            <div className="flex items-center gap-2.5">
              <Power size={18} strokeWidth={2.5} />
              <div>
                <p className="text-[14px] font-extrabold">Closed today</p>
                <p className="text-[12px] text-ink/60">Blocks all of today's slots instantly</p>
              </div>
            </div>
            <Switch checked={!!form.closed_today} onCheckedChange={toggleClosedToday} aria-label="Closed today" />
          </div>
        </Card>
      </FadeUp>

      <FadeUp delay={0.09}>
        <Card data-tour="tour-billing" className="flex flex-col items-start justify-between gap-3 bg-deepgreen p-5 text-paper sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-paper/60">Billing</p>
            <p className="num mt-1 text-[15px] font-bold">
              {salon.is_paid ? `Paid until ${salon.paid_until} · ${pkr(7000)}/mo` : "Unpaid — booking paused"}
            </p>
            <p className="mt-1 text-[12px] text-paper/60">JazzCash / Easypaisa / Bank — send screenshot on WhatsApp to BookKar.</p>
          </div>
          <a href={bookKarWaLink("Hi BookKar! Question about my billing.")} target="_blank" rel="noopener noreferrer" className="btn-wa btn-sm shrink-0">
            <MessageCircle size={14} strokeWidth={3} /> WhatsApp
          </a>
        </Card>
      </FadeUp>

      <FadeUp delay={0.1}>
        <Button onClick={save} disabled={saving} className="w-full" size="default">
          <Check size={16} strokeWidth={3} /> {saving ? "Saving…" : "Save Settings"}
        </Button>
      </FadeUp>
    </div>
  );
}

function parseH(label?: string): number | null {
  if (!label) return null;
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[2]);
}
