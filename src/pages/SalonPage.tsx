import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin, Share2, MessageCircle, Check, CalendarDays, Clock, Scissors,
  ChevronLeft, BadgeCheck, PartyPopper, Phone,
} from "lucide-react";
import {
  FadeUp, Stagger, StaggerItem, Tape, CategoryBadge, RatingBadge, Confetti, EmptyState, TakenStrike, Sticker,
} from "@/components/bits";
import { Card, Input, Label, Textarea, Skeleton, Button } from "@/components/ui/core";
import { useToast } from "@/components/Toast";
import { dataApi, type Booking, type Salon, type Service, type SlotsInfo } from "@/lib/data";
import { pkr, phoneMask, phoneValid, waLink, msgBookingRequest } from "@/lib/format";
import { addDays, humanDate, karachiNow, labelToMinutes, relativeDay, todayK, WEEKDAYS, weekday } from "@/lib/time";
import { cn } from "@/lib/utils";

type View = "loading" | "notfound" | "paused" | "empty" | "booking" | "success";

export default function SalonPage() {
  const { slug = "" } = useParams();
  const { toast } = useToast();

  const [salon, setSalon] = useState<Salon | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [view, setView] = useState<View>("loading");

  const [service, setService] = useState<Service | null>(null);
  const [date, setDate] = useState<string>(todayK());
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotsInfo | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [confetti, setConfetti] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  // ----- load salon -----
  useEffect(() => {
    setView("loading");
    dataApi
      .getSalonBySlug(slug)
      .then(({ salon, services, open }) => {
        setSalon(salon);
        setServices(services);
        if (!open) setView("paused");
        else if (services.length === 0) setView("empty");
        else setView("booking");
      })
      .catch(() => setView("notfound"));
  }, [slug]);

  // ----- load slots for date -----
  const loadSlots = useCallback(
    (d: string) => {
      if (!salon) return;
      dataApi
        .getSlots(salon.id, d)
        .then(setSlots)
        .catch(() => setSlots(null));
    },
    [salon]
  );

  useEffect(() => {
    if (view === "booking") loadSlots(date);
  }, [view, date, loadSlots]);

  // clear time when date changes
  useEffect(() => {
    setTime(null);
  }, [date]);

  const now = karachiNow();
  const dates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(todayK(), i)), []);

  const slotDisabled = useCallback(
    (slot: string) => {
      if (!slots) return true;
      if (slots.booked.includes(slot)) return true;
      if (slots.closed || slots.off_day) return true;
      if (date === now.date && (labelToMinutes(slot) ?? 0) * 60 <= now.secs) return true;
      return false;
    },
    [slots, date, now]
  );

  const dateDisabled = useCallback(
    (d: string) => {
      if (!salon) return false;
      if (slots?.off_day && d === date) return slots.off_day;
      return (salon.off_days || []).map((x) => x.slice(0, 3)).includes(WEEKDAYS[weekday(d)]);
    },
    [salon, slots, date]
  );

  const phoneOk = phoneValid(phone);
  const nameOk = name.trim().length >= 2;
  const canSubmit = Boolean(service && time && nameOk && phoneOk);

  const submit = async () => {
    setTouched(true);
    if (!service || !time) {
      toast("Pick a service and a time first", "error");
      return;
    }
    if (!nameOk || !phoneOk) {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast("Name and phone (03xx-xxxxxxx) are required", "error");
      return;
    }
    if (!salon) return;
    setSubmitting(true);
    try {
      const b = await dataApi.createBooking({
        salon_id: salon.id,
        service_id: service.id,
        date,
        time_slot: time,
        customer_name: name.trim(),
        customer_phone: phone,
        notes: notes.trim(),
      });
      setBooking(b);
      setView("success");
      setConfetti(true);
      setTimeout(() => setConfetti(false), 1800);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      if (e?.code === "SLOT_TAKEN") {
        setTime(null);
        loadSlots(date);
        toast("That slot was just booked — pick another", "error");
      } else {
        toast(e?.message || "Booking failed — try again", "error");
        loadSlots(date);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Link copied — share it anywhere ✓");
    } catch {
      toast("Could not copy link", "error");
    }
  };

  const resetAll = () => {
    setBooking(null);
    setService(null);
    setTime(null);
    setName("");
    setPhone("");
    setNotes("");
    setTouched(false);
    setDate(todayK());
    setView(services.length ? "booking" : "empty");
    window.scrollTo({ top: 0 });
  };

  // =================== RENDER ===================

  if (view === "loading") {
    return (
      <div className="container-bk py-10">
        <Skeleton className="h-44" />
        <div className="mt-6 grid gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      </div>
    );
  }

  if (view === "notfound" || !salon) {
    return (
      <div className="container-bk flex min-h-screen items-center justify-center py-10">
        <div className="w-full max-w-md">
          <EmptyState
            icon={<Scissors size={26} strokeWidth={2.5} />}
            title="Salon not found"
            sub="This link doesn't exist (yet). Browse live salons instead."
            action={
              <Link to="/salons" className="btn-primary">
                Find Salons
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  // ---------- header block (shared) ----------
  const header = (
    <section className="nav-safe-top relative border-b-2 border-ink" style={{ background: salon.photo_color }}>
      <div className="halftone-ink pointer-events-none absolute inset-0" aria-hidden />
      <div className="container-bk relative py-10 text-paper md:py-14">
        <div className="flex items-center justify-between gap-3">
          <Link to="/salons" className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-paper/40 bg-black/20 px-3 py-1.5 text-[13px] font-extrabold uppercase tracking-wider text-paper transition-colors hover:bg-black/30">
            <ChevronLeft size={15} strokeWidth={3} /> Salons
          </Link>
          <span className="pill bg-lime text-ink" style={{ transform: "rotate(2deg)" }}>
            B00K·KAR
          </span>
        </div>
        <FadeUp>
          <h1 className="headline mt-6 text-[40px] sm:text-6xl md:text-7xl" style={{ textShadow: "3px 3px 0 rgba(0,0,0,0.25)" }}>
            {salon.name}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="pill bg-white text-ink">
              <MapPin size={11} strokeWidth={3} /> {salon.area}
            </span>
            <RatingBadge rating={salon.rating} className="bg-lime text-ink" />
            <span className="pill bg-white/15 text-paper">{salon.open_time} – {salon.close_time}</span>
          </div>
          <p className="mt-3 max-w-lg text-[14px] font-medium text-paper/85">{salon.address}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={waLink(salon.whatsapp_number, `Hi ${salon.name}! I have a question.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-wa"
            >
              <MessageCircle size={16} strokeWidth={3} /> WhatsApp
            </a>
            <button onClick={share} className="btn-secondary">
              <Share2 size={16} strokeWidth={2.5} /> Share
            </button>
          </div>
        </FadeUp>
      </div>
    </section>
  );

  // ---------- PAUSED ----------
  if (view === "paused") {
    return (
      <div className="min-h-screen">
        {header}
        <div className="container-bk py-12">
          <div className="mx-auto max-w-md">
            <Card className="p-7 text-center">
              <Tape className="tape-top" rot={-2} />
              <div className="mx-auto flex h-16 w-16 rotate-[-3deg] items-center justify-center rounded-2xl border-2 border-ink bg-[#FFD84D] shadow-hardsm">
                <Clock size={26} strokeWidth={2.5} />
              </div>
              <h2 className="headline mt-4 text-3xl">Bookings Paused</h2>
              <p className="mt-2 text-[14px] text-ink/70">
                {salon.name} isn't taking online bookings right now — khayal rakhna, hum jald wapis!
              </p>
              <p className="text-[14px] text-ink/70">Contact the salon directly:</p>
              <a
                href={waLink(salon.whatsapp_number, `Hi ${salon.name}! I want to book an appointment.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-wa mt-4 w-full"
              >
                <MessageCircle size={16} strokeWidth={3} /> Contact Salon on WhatsApp
              </a>
              <Link to="/salons" className="btn-secondary mt-3 w-full">
                Find another salon
              </Link>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // ---------- EMPTY SERVICES ----------
  if (view === "empty") {
    return (
      <div className="min-h-screen">
        {header}
        <div className="container-bk py-12">
          <div className="mx-auto max-w-md">
            <EmptyState
              icon={<Scissors size={26} strokeWidth={2.5} />}
              title="This salon is setting up its services."
              sub="Check back soon — prices and times are on the way."
              action={
                <a
                  href={waLink(salon.whatsapp_number, `Hi ${salon.name}! When do you open bookings?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wa"
                >
                  <MessageCircle size={16} strokeWidth={3} /> Ask on WhatsApp
                </a>
              }
            />
          </div>
        </div>
      </div>
    );
  }

  // ---------- SUCCESS ----------
  if (view === "success" && booking) {
    const msg = msgBookingRequest(salon.name, booking.service_name, booking.date, booking.time_slot, booking.customer_name, booking.customer_phone);
    return (
      <div className="min-h-screen bg-paper">
        <Confetti show={confetti} />
        <div className="container-bk py-12">
          <div className="mx-auto max-w-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
              <Card className="p-7 text-center">
                <Tape className="tape-top" rot={-2} />
                <div className="sticker-cut relative mx-auto flex h-20 w-20 rotate-[-2deg] items-center justify-center rounded-full border-2 border-ink bg-lime">
                  <Check size={38} strokeWidth={4} className="text-ink" />
                  <span className="absolute -right-2 -top-2 rotate-12 rounded-full border-2 border-ink bg-brand px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                    New
                  </span>
                </div>
                <h2 className="headline mt-5 text-3xl">Booking received!</h2>
                <p className="mt-2 text-[14px] text-ink/70">
                  {salon.name} will confirm on WhatsApp shortly. Aapki booking save ho gayi hai ✓
                </p>

                <div className="torn-both ticket-shadow mt-5 border-2 border-ink bg-paper p-4 pt-6 text-left">
                  <div className="flex items-center justify-between border-b-2 border-dashed border-ink/25 pb-3">
                    <span className="text-[12px] font-extrabold uppercase tracking-widest text-ink/70">Booking</span>
                    <span className="pill sticker-cut bg-lime text-ink" style={{ transform: "rotate(2deg)" }}>
                      Pending
                    </span>
                  </div>
                  <dl className="mt-3 space-y-2 text-[14px]">
                    {[
                      ["Salon", salon.name],
                      ["Service", booking.service_name],
                      ["Date", `${relativeDay(booking.date)} · ${humanDate(booking.date)}`],
                      ["Time", booking.time_slot],
                      ["Name", booking.customer_name],
                      ["Phone", booking.customer_phone],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4">
                        <dt className="font-bold text-ink/65">{k}</dt>
                        <dd className="num text-right font-bold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-3 flex justify-between border-t-2 border-dashed border-ink/20 pt-3">
                    <span className="text-[12px] font-extrabold uppercase tracking-widest text-ink/65">Total</span>
                    <span className="num font-display text-lg">{pkr(service?.price_pkr ?? 0)}</span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border-2 border-ink bg-wa/10 p-4 text-left">
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/65">WhatsApp message preview</p>
                  <p className="mt-2 rounded-2xl rounded-tl-sm border-2 border-ink bg-white px-3.5 py-2.5 text-[13px] font-medium leading-relaxed">{msg}</p>
                </div>

                <a
                  href={waLink(salon.whatsapp_number, msg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wa mt-5 w-full"
                >
                  <MessageCircle size={16} strokeWidth={3} /> Open WhatsApp
                </a>
                <button onClick={resetAll} className="btn-secondary mt-3 w-full">
                  Done
                </button>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- BOOKING ----------
  const summaryContent = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-extrabold uppercase tracking-widest text-ink/65">Your booking</span>
        <BadgeCheck size={16} className="text-deepgreen" />
      </div>
      <div className="mt-3 space-y-2 text-[14px]">
        <div className="flex justify-between gap-3">
          <span className="font-bold text-ink/65">Service</span>
          <span className="text-right font-bold">{service ? service.name : <span className="text-ink/60">Pick one ↑</span>}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="font-bold text-ink/65">Date</span>
          <span className="num text-right font-bold">{time ? `${relativeDay(date)} · ${humanDate(date)}` : date ? humanDate(date) : "—"}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="font-bold text-ink/65">Time</span>
          <span className="num text-right font-bold">{time || "—"}</span>
        </div>
      </div>
      <div className="mt-3 flex justify-between border-t-2 border-dashed border-ink/20 pt-3">
        <span className="text-[12px] font-extrabold uppercase tracking-widest text-ink/65">Total</span>
        <span className="num font-display text-xl">{service ? pkr(service.price_pkr) : "—"}</span>
      </div>
      <button onClick={submit} disabled={!canSubmit || submitting} className={cn("mt-4 w-full", canSubmit ? "btn-primary" : "btn-secondary")}>
        <MessageCircle size={16} strokeWidth={3} /> {submitting ? "Booking…" : "Confirm on WhatsApp"}
      </button>
      <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-widest text-ink/60">No app · No account · No login</p>
    </>
  );

  return (
    <div className="min-h-screen bg-paper pb-28 lg:pb-10">
      {header}

      <div className="container-bk grid gap-8 py-8 lg:grid-cols-[1fr,360px] lg:py-12">
        {/* ---------- LEFT ---------- */}
        <div className="min-w-0 space-y-10">
          {/* SERVICES */}
          <section>
            <FadeUp>
              <h2 className="headline text-2xl md:text-3xl">
                <span className="text-brand">1 ·</span> Pick a service
              </h2>
            </FadeUp>
            <Stagger className="mt-5 grid gap-4 sm:grid-cols-2">
              {services.map((s, svcIdx) => {
                const active = service?.id === s.id;
                return (
                  <StaggerItem key={s.id}>
                    <button
                      onClick={() => setService(s)}
                      aria-pressed={active}
                      className={cn(
                        "relative w-full rounded-2xl border-2 border-ink bg-white p-4 text-left shadow-hard transition-all duration-150 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none hover:-translate-y-0.5",
                        !active && ["-rotate-[1.6deg]", "rotate-[1.2deg]", "-rotate-[0.9deg]", "rotate-[2deg]"][svcIdx % 4],
                        active && "-rotate-1 border-brand bg-white ring-2 ring-brand"
                      )}
                    >
                      {/* torn tape on the top edge — left side only, never over the badge or check */}
                      <Tape tone={active ? "tape-lime" : ""} className="-top-3 left-6" rot={svcIdx % 2 === 0 ? -4 : 3} />
                      {active && (
                        <span className="pill sticker-cut absolute -top-3.5 right-4 z-10 rotate-[4deg] bg-brand text-white">
                          <Check size={11} strokeWidth={4} /> Picked
                        </span>
                      )}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <CategoryBadge category={s.category} />
                          <h3 className="mt-2 truncate text-[16px] font-extrabold">{s.name}</h3>
                          <p className="num mt-1 text-[13px] font-semibold text-ink/60">{s.duration_mins} mins</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="num font-display text-xl">{pkr(s.price_pkr)}</p>
                          <span
                            className={cn(
                              "mt-1.5 inline-flex h-9 min-w-[72px] items-center justify-center gap-1 rounded-lg border-2 border-ink px-2 text-[12px] font-extrabold uppercase transition-colors",
                              active ? "bg-brand text-white" : "bg-paper text-ink"
                            )}
                          >
                            {active ? (
                              <>
                                <Check size={13} strokeWidth={4} /> Picked
                              </>
                            ) : (
                              "Select"
                            )}
                          </span>
                        </div>
                      </div>
                    </button>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </section>

          {/* DATE */}
          <section>
            <FadeUp>
              <h2 className="headline text-2xl md:text-3xl">
                <span className="text-brand">2 ·</span> Pick a day
              </h2>
            </FadeUp>
            <div className="no-scrollbar -mx-4 mt-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {dates.map((d) => {
                const disabled = dateDisabled(d);
                const selected = date === d;
                const isToday = d === todayK();
                return (
                  <button
                    key={d}
                    disabled={disabled}
                    onClick={() => setDate(d)}
                    aria-pressed={selected}
                    className={cn(
                      "relative flex min-h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-t-xl rounded-b-lg border-2 border-b-0 border-ink px-2 transition-all active:scale-95",
                      selected
                        ? "-translate-y-1 bg-deepgreen text-paper shadow-uneven ring-2 ring-lime ring-offset-2 ring-offset-paper"
                        : isToday
                          ? "bg-deepgreen text-paper"
                          : "bg-white text-ink hover:bg-paper",
                      disabled && "cursor-not-allowed bg-ink/10 text-ink/60 line-through"
                    )}
                  >
                    {selected && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-ink bg-lime" aria-hidden />}
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">{relativeDay(d)}</span>
                    <span className="num font-display text-2xl">{Number(d.slice(8, 10))}</span>
                    <span className="text-[11px] font-bold uppercase">{humanDate(d).split(" ")[1]}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* TIME */}
          <section>
            <FadeUp>
              <h2 className="headline text-2xl md:text-3xl">
                <span className="text-brand">3 ·</span> Pick a time
              </h2>
              <p className="mt-1 text-[13px] font-semibold text-ink/65">
                <Clock size={13} className="mr-1 inline" /> Every 45 mins · greyed = already booked
              </p>
            </FadeUp>
            {!slots ? (
              <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {Array.from({ length: 12 }).map((_, i) => (
                  <Skeleton key={i} className="h-[52px]" />
                ))}
              </div>
            ) : slots.closed ? (
              <div className="mt-4">
                <EmptyState icon={<CalendarDays size={24} strokeWidth={2.5} />} title="Salon is closed today" sub="Try another day — slots reopen tomorrow." />
              </div>
            ) : slots.off_day ? (
              <div className="mt-4">
                <EmptyState icon={<CalendarDays size={24} strokeWidth={2.5} />} title="Closed on this day" sub={`${salon.name} is off on ${WEEKDAYS[weekday(date)]}. Pick another day.`} />
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {slots.slots.map((slot, i) => {
                  const disabled = slotDisabled(slot);
                  const selected = time === slot;
                  return (
                    <button
                      key={slot}
                      disabled={disabled}
                      onClick={() => setTime(slot)}
                      aria-pressed={selected}
                      style={{ transform: `rotate(${[-0.5, 0.4, -0.3, 0.6, -0.4, 0.3][i % 6]}deg) translateY(${i % 2 ? 2 : 0}px)` }}
                      className={cn(
                        "num relative flex min-h-[52px] flex-col items-center justify-center rounded-lg border-2 border-ink px-1 text-[12px] font-bold transition-all active:scale-95",
                        selected
                          ? "bg-deepgreen text-paper shadow-hard"
                          : disabled
                            ? "cursor-not-allowed bg-ink/10 text-ink/60"
                            : "bg-white text-ink hover:bg-paper hover:shadow-hardsm"
                      )}
                    >
                      {disabled && !selected && <TakenStrike />}
                      <span>{slot}</span>
                      {disabled && !selected && <span className="text-[8px] font-extrabold uppercase tracking-[0.18em] text-ink/60">Taken</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* CUSTOMER FORM */}
          <section ref={formRef}>
            <FadeUp>
              <h2 className="headline text-2xl md:text-3xl">
                <span className="text-brand">4 ·</span> Your details
              </h2>
              <p className="mt-1 text-[13px] font-semibold text-ink/65">No login. No password. Sirf naam aur number.</p>
            </FadeUp>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="bk-name">Name *</Label>
                <Input
                  id="bk-name"
                  placeholder="e.g. Ayesha Khan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched(true)}
                  aria-invalid={touched && !nameOk}
                  className={touched && !nameOk ? "border-[#FF8A80]" : ""}
                />
                {touched && !nameOk && <p className="mt-1.5 text-[12px] font-bold text-[#B3261E]">Please enter your name</p>}
              </div>
              <div>
                <Label htmlFor="bk-phone">Phone * (03xx-xxxxxxx)</Label>
                <Input
                  id="bk-phone"
                  inputMode="tel"
                  placeholder="03xx-xxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(phoneMask(e.target.value))}
                  onBlur={() => setTouched(true)}
                  aria-invalid={touched && !phoneOk}
                  className={cn("num", touched && !phoneOk ? "border-[#FF8A80]" : "")}
                />
                {touched && !phoneOk && (
                  <p className="mt-1.5 text-[12px] font-bold text-[#B3261E]">Must be 11 digits starting with 03</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="bk-notes">Notes (optional)</Label>
                <Textarea id="bk-notes" placeholder="e.g. window seat, lehenga length… anything the salon should know" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div>
            <button onClick={submit} disabled={!canSubmit || submitting} className={cn("mt-5 w-full sm:w-auto", canSubmit ? "btn-primary px-8" : "btn-secondary px-8")}>
              <MessageCircle size={16} strokeWidth={3} /> {submitting ? "Booking…" : "Confirm on WhatsApp"}
            </button>
          </section>
        </div>

        {/* ---------- RIGHT (desktop summary) ---------- */}
        <aside className="hidden lg:block">
          <div className="sticky top-6">
            <Card className="tilt-b p-5">
              <Tape className="tape-top" rot={-2} />
              {summaryContent}
            </Card>
          </div>
        </aside>
      </div>

      {/* ---------- MOBILE STICKY SUMMARY ---------- */}
      <AnimatePresence>
        {service && (
          <motion.div
            initial={{ y: 90 }}
            animate={{ y: 0 }}
            exit={{ y: 90 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="torn-top fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-[18px] lg:hidden"
          >
            <div className="mx-auto flex max-w-[520px] items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-extrabold">{service.name}</p>
                <p className="num truncate text-[12px] font-semibold text-ink/60">
                  {relativeDay(date)} · {humanDate(date)} {time ? `· ${time}` : ""} · {pkr(service.price_pkr)}
                </p>
              </div>
              <button onClick={submit} disabled={!canSubmit || submitting} className={cn("shrink-0", canSubmit ? "btn-wa btn-sm" : "btn-secondary btn-sm")}>
                <MessageCircle size={15} strokeWidth={3} /> Confirm
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
