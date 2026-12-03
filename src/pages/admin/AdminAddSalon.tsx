import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Check, Wand2 } from "lucide-react";
import { Card, Input, Select, Label, Button } from "@/components/ui/core";
import { FadeUp, Tape } from "@/components/bits";
import { useToast } from "@/components/Toast";
import { dataApi } from "@/lib/data";
import { phoneMask, phoneValid, slugify } from "@/lib/format";
import { AREAS, CATEGORIES, HOUR_OPTS } from "@/lib/time";
import { cn } from "@/lib/utils";

const ACCENTS = ["#FF5400", "#034102", "#D9FF3D", "#FFC2D1", "#111111"];
const PHOTO_COLORS = ["#034102", "#1D1D1D", "#5E0B3D", "#7A3B00", "#0B3D5E"];

interface SvcRow {
  name: string;
  price_pkr: string;
  duration_mins: string;
  category: string;
}

const emptySvc = (): SvcRow => ({ name: "", price_pkr: "", duration_mins: "30", category: "Hair" });

export default function AdminAddSalon() {
  const { toast } = useToast();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [area, setArea] = useState(AREAS[0]);
  const [address, setAddress] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [phone, setPhone] = useState("");
  const [openTime, setOpenTime] = useState("10:00 AM");
  const [closeTime, setCloseTime] = useState("08:00 PM");
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [photo, setPhoto] = useState(PHOTO_COLORS[0]);
  const [services, setServices] = useState<SvcRow[]>([emptySvc(), emptySvc(), emptySvc()]);
  const [busy, setBusy] = useState(false);

  // auto-slug from name until user edits it manually
  useEffect(() => {
    if (!slugEdited) setSlug(slugify(name));
  }, [name, slugEdited]);

  const slugPreview = useMemo(() => slug || "your-salon", [slug]);

  const setSvc = (i: number, patch: Partial<SvcRow>) =>
    setServices((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const submit = async () => {
    if (!name.trim()) return toast("Salon name is required", "error");
    if (!slug.trim()) return toast("Booking link is required", "error");
    if (!phoneValid(whatsapp)) return toast("WhatsApp must be 03xx-xxxxxxx (11 digits)", "error");
    const clean = services.filter((s) => s.name.trim());
    if (clean.length === 0) return toast("Add at least one service", "error");
    for (const s of clean) {
      if (!Number(s.price_pkr) || Number(s.price_pkr) < 0) return toast(`Price for "${s.name}" is invalid`, "error");
      if (!Number(s.duration_mins) || Number(s.duration_mins) <= 0) return toast(`Duration for "${s.name}" is invalid`, "error");
    }
    setBusy(true);
    try {
      const salon = await dataApi.adminAddSalon({
        name: name.trim(),
        slug,
        area,
        address: address.trim(),
        whatsapp_number: whatsapp,
        phone: phone.replace(/\D/g, ""),
        accent_color: accent,
        photo_color: photo,
        open_time: openTime,
        close_time: closeTime,
        services: clean.map((s) => ({
          name: s.name.trim(),
          price_pkr: Number(s.price_pkr),
          duration_mins: Number(s.duration_mins),
          category: s.category,
        })),
      });
      toast("Salon added — live on /salons ✓");
      nav(`/admin/salons`);
      void salon;
    } catch (e: any) {
      toast(e?.message || "Failed to add salon", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <FadeUp>
        <h1 className="headline text-3xl md:text-4xl">Add New Salon</h1>
        <p className="text-[13px] font-semibold text-ink/70">Salon appears on /salons with its own booking page.</p>
      </FadeUp>

      <FadeUp delay={0.04}>
        <Card className="p-5">
          <h2 className="font-display text-xl uppercase">Salon details</h2>
          <div className="mt-4 grid gap-4">
            <div>
              <Label htmlFor="ns-name">Name</Label>
              <Input id="ns-name" placeholder="e.g. Studio 9 Salon" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="ns-slug">
                <Wand2 size={11} className="mr-1 inline" /> Booking link (auto-generated, editable)
              </Label>
              <div className="flex items-center gap-2">
                <span className="num shrink-0 rounded-xl border-2 border-ink bg-paper px-3 py-2.5 text-[14px] font-bold text-ink/60">/s/</span>
                <Input id="ns-slug" className="num" placeholder="studio-9" value={slug} onChange={(e) => { setSlug(slugify(e.target.value)); setSlugEdited(true); }} />
              </div>
              <p className="num mt-1.5 text-[12px] font-bold text-ink/60">Public page: bookkar.pk/s/{slugPreview}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ns-area">Area</Label>
                <Select id="ns-area" value={area} onChange={(e) => setArea(e.target.value)}>
                  {AREAS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ns-wa">WhatsApp number</Label>
                <Input id="ns-wa" className="num" inputMode="tel" placeholder="03xx-xxxxxxx" value={phoneMask(whatsapp)} onChange={(e) => setWhatsapp(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="ns-address">Address</Label>
              <Input id="ns-address" placeholder="Shop 4, Main Blvd, Lahore" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ns-open">Open time</Label>
                <Select id="ns-open" className="num" value={openTime} onChange={(e) => setOpenTime(e.target.value)}>
                  {HOUR_OPTS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ns-close">Close time</Label>
                <Select id="ns-close" className="num" value={closeTime} onChange={(e) => setCloseTime(e.target.value)}>
                  {HOUR_OPTS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ns-phone">Phone (optional)</Label>
                <Input id="ns-phone" className="num" inputMode="tel" placeholder="03xx-xxxxxxx" value={phoneMask(phone)} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <Label>Accent color</Label>
                <div className="flex gap-2 pt-1" role="radiogroup" aria-label="Accent color">
                  {ACCENTS.map((c) => (
                    <button
                      key={c}
                      role="radio"
                      aria-checked={accent === c}
                      aria-label={`Accent ${c}`}
                      onClick={() => setAccent(c)}
                      className={cn("h-11 w-11 rounded-xl border-2 border-ink active:scale-90", accent === c && "ring-2 ring-ink ring-offset-2 ring-offset-white")}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label>Header color</Label>
              <div className="flex gap-2" role="radiogroup" aria-label="Header color">
                {PHOTO_COLORS.map((c) => (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={photo === c}
                    aria-label={`Header ${c}`}
                    onClick={() => setPhoto(c)}
                    className={cn("h-11 w-11 rounded-xl border-2 border-ink active:scale-90", photo === c && "ring-2 ring-ink ring-offset-2 ring-offset-white")}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        </Card>
      </FadeUp>

      <FadeUp delay={0.07}>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl uppercase">Initial services</h2>
            <button onClick={() => setServices((r) => [...r, emptySvc()])} className="btn-secondary btn-sm" disabled={services.length >= 8}>
              <Plus size={14} strokeWidth={3} /> Add row
            </button>
          </div>
          <p className="mt-1 text-[12px] font-semibold text-ink/65">Add up to 3 at once (or more with + Add row).</p>
          <div className="mt-4 space-y-3">
            {services.map((s, i) => (
              <div
                key={i}
                className={cn(
                  "relative grid grid-cols-[1fr,88px,72px] items-end gap-2 rounded-2xl border-2 border-ink bg-white p-3 pt-6 shadow-hardsm sm:grid-cols-[1fr,100px,88px,130px]",
                  ["-rotate-[0.8deg]", "rotate-[0.7deg]", "-rotate-[0.5deg]", "rotate-[1deg]"][i % 4]
                )}
              >
                {i < 3 && <Tape tone={i % 2 ? "tape-lime" : ""} className="-top-3 left-8" rot={i % 2 ? 3 : -4} />}
                <div>
                  <Label htmlFor={`sv-name-${i}`}>Service {i + 1}</Label>
                  <Input id={`sv-name-${i}`} placeholder="e.g. Women Haircut" value={s.name} onChange={(e) => setSvc(i, { name: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor={`sv-price-${i}`}>PKR</Label>
                  <Input id={`sv-price-${i}`} className="num" inputMode="numeric" placeholder="2500" value={s.price_pkr} onChange={(e) => setSvc(i, { price_pkr: e.target.value.replace(/\D/g, "") })} />
                </div>
                <div>
                  <Label htmlFor={`sv-min-${i}`}>Mins</Label>
                  <Input id={`sv-min-${i}`} className="num" inputMode="numeric" placeholder="45" value={s.duration_mins} onChange={(e) => setSvc(i, { duration_mins: e.target.value.replace(/\D/g, "") })} />
                </div>
                <div className="col-span-3 grid grid-cols-[1fr,auto] gap-2 sm:col-span-1 sm:col-start-auto">
                  <Select value={s.category} onChange={(e) => setSvc(i, { category: e.target.value })} aria-label="Category">
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                  {services.length > 1 && (
                    <button onClick={() => setServices((rows) => rows.filter((_, idx) => idx !== i))} className="icon-btn hover:bg-softpink" aria-label={`Remove service row ${i + 1}`} title="Remove row">
                      <Trash2 size={15} className="text-[#B3261E]" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </FadeUp>

      <FadeUp delay={0.1}>
        <Button onClick={submit} disabled={busy} className="w-full">
          <Check size={16} strokeWidth={3} /> {busy ? "Adding…" : "Add Salon — Live Instantly"}
        </Button>
        <p className="mt-2 text-center text-[12px] font-semibold text-ink/65">
          Setup fee 10,000 PKR one-time · First month 7,000 PKR · Salon starts Paid until 1st of next month
        </p>
      </FadeUp>
    </div>
  );
}
