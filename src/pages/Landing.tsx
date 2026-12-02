import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Link2, MousePointerClick, MessageCircle, Check, CalendarCheck, Banknote,
  Infinity as InfinityIcon, SlidersHorizontal, LifeBuoy, ChevronDown, MapPin, ArrowRight, Store,
} from "lucide-react";
import { PublicNav, Footer, bookKarWaLink } from "@/components/chrome";
import { FadeUp, Tape, Sticker, Logo, SketchUnderline, MarkerSwipe, EmptyState } from "@/components/bits";
import { Card, Skeleton } from "@/components/ui/core";
import { dataApi, type SalonCard } from "@/lib/data";
import { pkr } from "@/lib/format";
import { cn } from "@/lib/utils";

const MARQUEE = ["NO MISSED CALLS", "BOOK IN 30 SECONDS", "WHATSAPP CONFIRMED", "CANCEL ANYTIME"];
const TILTS = ["tilt-a", "tilt-b", "tilt-c", "tilt-d", "tilt-e"];

function MarqueeStrip() {
  const items = [...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE];
  return (
    <div className="relative z-10 -my-3 -rotate-1 border-y-2 border-ink bg-lime py-3">
      <div className="marquee-track gap-0">
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0 items-center" aria-hidden={half === 1}>
            {items.map((t, i) => (
              <span key={`${half}-${i}`} className="flex items-center gap-4 whitespace-nowrap px-4 font-display text-lg uppercase tracking-wide text-ink">
                {t === "WHATSAPP CONFIRMED" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-wa px-3 py-0.5 text-white">
                    <MessageCircle size={14} strokeWidth={3} /> WhatsApp Confirmed
                  </span>
                ) : (
                  t
                )}
                <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-ink bg-brand" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ Hero collage cards ============
   Mobile (<md): stacked column, 12px gap, each card slightly rotated —
   nothing absolute, nothing clipped. md+: absolute collage that hangs
   over the hero's bottom edge like pasted paper. */
function HeroCards() {
  return (
    <div className="relative mx-auto mt-3 flex w-full max-w-[360px] flex-col gap-3 md:mt-0 md:h-[400px] md:max-w-none md:translate-y-6 lg:h-[420px]">
      {/* main booking card */}
      <motion.div
        className="card-bk rough-edge relative w-full -rotate-1 p-4 pt-5 md:absolute md:left-0 md:top-8 md:w-[250px]"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* tape centered on the top edge — label (left) and badge (right) stay clear */}
        <Tape className="-top-3 left-1/2 -ml-12" rot={-3} />
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-ink/70">Live booking</span>
          <span className="pill sticker-cut bg-lime text-ink" style={{ transform: "rotate(3deg)" }}>
            Confirmed
          </span>
        </div>
        <p className="font-display text-2xl uppercase text-ink">Ayesha</p>
        <p className="mt-1 text-[14px] font-bold text-ink/70">Haircut · Glow Salon</p>
        <p className="num mt-2 text-[13px] font-semibold text-ink/60">Today, 2:00 PM · DHA Phase 5</p>
        <div className="mt-3 flex items-center gap-1.5 rounded-xl border-2 border-ink bg-paper px-2.5 py-2">
          <MessageCircle size={13} strokeWidth={3} className="shrink-0 text-deepgreen" />
          <span className="min-w-0 flex-1 text-[12px] font-bold leading-snug text-ink">
            "Hi Glow Salon, I want a haircut…"
          </span>
        </div>
      </motion.div>

      {/* slot locked card */}
      <motion.div
        className="card-bk rough-edge relative w-full rotate-[1.25deg] bg-lime p-3.5 md:absolute md:right-0 md:top-0 md:w-[185px]"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
      >
        <Tape tone="tape-pink" className="-top-3 right-6" rot={5} />
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/70">Slot locked</p>
        <p className="num font-display text-3xl text-ink">02:00 PM</p>
        <p className="text-[12px] font-bold text-ink/70">Taken · next slot 02:45</p>
      </motion.div>

      {/* money card */}
      <motion.div
        className="card-bk rough-edge relative w-full -rotate-[0.75deg] bg-softpink p-3.5 md:absolute md:bottom-0 md:right-4 md:w-[205px]"
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 1.1 }}
      >
        <Tape className="-top-3 left-1/2 -ml-12" rot={-3} />
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/70">This week</p>
        <p className="num font-display text-4xl leading-none text-ink">18</p>
        <p className="text-[12px] font-bold text-ink/70">bookings · 0 missed calls</p>
      </motion.div>
    </div>
  );
}

export default function Landing() {
  const [salons, setSalons] = useState<SalonCard[] | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    dataApi
      .listSalons()
      .then((s) => setSalons(s.slice(0, 3)))
      .catch(() => setSalons([]));
  }, []);

  return (
    <div className="min-h-screen">
      <PublicNav />

      {/* ================= HERO — deep green, halftone ink, collage ================= */}
      <section className="halftone-paper nav-safe-top relative overflow-visible border-b-2 border-ink bg-deepgreen text-paper">
        <div className="container-bk grid items-start gap-6 py-12 pb-14 md:grid-cols-2 md:py-16 md:pb-10">
          <div>
            <FadeUp>
              <span className="pill sticker-cut bg-brand text-white" style={{ transform: "rotate(-3deg)" }}>
                ⚡ For salons in Lahore
              </span>
            </FadeUp>
            <FadeUp delay={0.05}>
              <h1 className="headline misprint mt-5 text-[42px] sm:text-[54px] md:text-[60px]">
                Your salon,
                <br />
                <span className="relative inline-block">
                  <MarkerSwipe>booked</MarkerSwipe>
                </span>{" "}
                while
                <br />
                you work.
                {/* hand-drawn SVG underline — in normal flow below the word, 4px gap */}
                <SketchUnderline className="mt-[4px] w-[3.2em] max-w-full" />
              </h1>
            </FadeUp>
            <FadeUp delay={0.1}>
              <p className="mt-5 max-w-md text-[16px] font-medium leading-relaxed text-paper/85">
                Customers book in 30 seconds from your Instagram bio. No missed calls. No app download.
              </p>
            </FadeUp>
            <FadeUp delay={0.15}>
              <div className="relative mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link to="/salons" className="btn-lime">
                  See Live Demo Salons <ArrowRight size={16} strokeWidth={3} />
                </Link>
                <a
                  href={bookKarWaLink("Hi BookKar! I want BookKar for my salon.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  Get BookKar — 7,000 PKR/mo
                </a>
                {/* handwritten margin note, like a real poster annotation */}
                <span
                  className="script absolute -top-9 right-0 hidden rotate-[-4deg] text-[24px] font-bold text-lime sm:block"
                  aria-hidden
                >
                  lahore wali booking, asaan ↴
                </span>
              </div>
              <p className="script mt-3 rotate-[-4deg] text-[22px] font-bold text-lime sm:hidden">lahore wali booking, asaan</p>
            </FadeUp>
            <FadeUp delay={0.2}>
              {/* English line, then Urdu on its OWN line — white, RTL, readable */}
              <p className="mt-5 text-[12px] font-bold uppercase tracking-widest text-paper/60">
                Setup 10,000 PKR one-time · Month to month · No contract
              </p>
              <p dir="rtl" lang="ur" className="urdu mt-1.5 text-right text-[14px] text-white">
                سیٹ اپ ۱۰,۰۰۰ روپے صرف ایک بار — ماہ بہ ماہ، کوئی معاہدہ نہیں۔ واٹس ایپ پر کینسل کریں۔
              </p>
            </FadeUp>
          </div>
          <FadeUp delay={0.12} className="relative z-20">
            <HeroCards />
          </FadeUp>
        </div>
      </section>

      {/* ================= MARQUEE ================= */}
      <MarqueeStrip />

      {/* ================= HOW IT WORKS ================= */}
      <section id="how-it-works" className="container-bk py-16 md:py-24">
        <FadeUp>
          <span className="pill sticker-cut bg-softpink text-ink" style={{ transform: "rotate(-3deg)" }}>
            How it works
          </span>
          <h2 className="headline misprint mt-4 text-4xl md:text-5xl">3 steps. Zero phone calls.</h2>
        </FadeUp>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", icon: <Link2 size={22} strokeWidth={2.5} />, title: "Share your link in bio", text: "You get bookkar.pk/s/your-salon. Put it in your Instagram bio. Done.", tone: "bg-white", tilt: "tilt-a" },
            { n: "02", icon: <MousePointerClick size={22} strokeWidth={2.5} />, title: "Customer picks service + time", text: "They tap a service, pick a free slot, enter name + phone. No app, no account.", tone: "bg-lime", tilt: "tilt-b" },
            { n: "03", icon: <MessageCircle size={22} strokeWidth={2.5} />, title: "You confirm on WhatsApp", text: "Booking lands in your dashboard. One tap opens WhatsApp to confirm.", tone: "bg-softpink", tilt: "tilt-c" },
          ].map((s, i) => (
            <FadeUp key={s.n} delay={i * 0.06}>
              <Card hover className={`h-full p-6 ${s.tilt}`}>
                <Tape tone={i === 1 ? "tape-pink" : i === 2 ? "tape-lime" : ""} className="tape-top" rot={i % 2 === 0 ? -4 : 3} />
                <div className="flex items-start justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-white shadow-hardsm">{s.icon}</span>
                  <span className="num font-display text-4xl text-ink/15">{s.n}</span>
                </div>
                <h3 className="mt-4 font-display text-xl uppercase">{s.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink/70">{s.text}</p>
              </Card>
            </FadeUp>
          ))}
        </div>
      </section>

      {/* ================= DEMO SALONS ================= */}
      <section id="demo-salons" className="border-y-2 border-ink bg-white/40 py-16 md:py-24">
        <div className="container-bk">
          <FadeUp>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="pill sticker-cut bg-lime text-ink" style={{ transform: "rotate(2deg)" }}>
                  Live demos
                </span>
                <h2 className="headline misprint mt-4 text-4xl md:text-5xl">Try it like a customer</h2>
              </div>
              <Link to="/salons" className="btn-secondary btn-sm">
                All salons <ArrowRight size={14} strokeWidth={3} />
              </Link>
            </div>
          </FadeUp>
          <div className="mt-10">
            {salons === null ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-56" />)}
              </div>
            ) : salons.length === 0 ? (
              <EmptyState
                icon={<Store size={26} strokeWidth={2.5} />}
                title="New salons joining soon"
                sub="Get BookKar to be first in your area."
                action={
                  <a
                    href={bookKarWaLink("Hi BookKar! I want BookKar for my salon.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    <MessageCircle size={16} strokeWidth={3} /> Get BookKar
                  </a>
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {salons.map((s, i) => (
                  <FadeUp key={s.id} delay={i * 0.06}>
                    <Link to={`/s/${s.slug}`} className="block" aria-label={`Book at ${s.name}`}>
                      <Card hover className={cn("overflow-hidden", TILTS[i % TILTS.length])}>
                        <div className="relative flex h-24 items-end p-4" style={{ background: s.photo_color }}>
                          <div className="halftone-paper pointer-events-none absolute inset-0" aria-hidden />
                          <span className="pill sticker-cut relative bg-white text-ink" style={{ transform: "rotate(-3deg)" }}>
                            {s.area}
                          </span>
                        </div>
                        <div className="p-4">
                          <h3 className="font-display text-xl uppercase">{s.name}</h3>
                          <p className="mt-1 text-[13px] text-ink/60">
                            {s.services_count} services · from <span className="num font-bold text-ink">{s.from_price ? pkr(s.from_price) : "—"}</span>
                          </p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {s.categories.slice(0, 3).map((c) => (
                              <span key={c} className="pill bg-paper text-ink">{c}</span>
                            ))}
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </FadeUp>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= PRICING ================= */}
      <section id="pricing" className="container-bk py-16 pb-16 md:py-24 md:pb-20">
        <FadeUp>
          <span className="pill sticker-cut bg-brand text-white" style={{ transform: "rotate(-3deg)" }}>
            Pricing
          </span>
          <h2 className="headline misprint mt-4 text-4xl md:text-5xl">
            One price.{" "}
            <span className="inline-block translate-y-1 rotate-[-1deg]">
              <MarkerSwipe>Sab kuch</MarkerSwipe>
            </span>{" "}
            included.
          </h2>
        </FadeUp>
        {/* px-4 container = 16px horizontal padding · pb covers Yearly CTA at 375px */}
        <div className="mt-10 grid gap-6 pb-2 md:grid-cols-2 md:pb-6">
          <FadeUp>
            <Card hover className="peeled tilt-c h-full p-7">
              <Tape className="tape-top" rot={-3} />
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-2xl uppercase">Monthly</h3>
                <Sticker tone="bg-lime text-ink" className="-mr-1 -mt-1 shrink-0">Popular</Sticker>
              </div>
              <p className="num mt-4 font-display text-5xl">
                7,000<span className="text-xl"> PKR</span>
                <span className="text-lg text-ink/50">/mo</span>
              </p>
              <ul className="mt-5 space-y-2.5 text-[14px] font-medium">
                {["Your own booking page + link", "Unlimited bookings", "Change prices anytime", "WhatsApp confirmations", "Support on WhatsApp"].map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime">
                      <Check size={11} strokeWidth={4} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href={bookKarWaLink("Hi BookKar! I want the monthly plan (7,000 PKR/mo) for my salon.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-6 w-full"
              >
                Get BookKar for My Salon
              </a>
            </Card>
          </FadeUp>
          {/* slight overlap on mobile: -mt-2 pulls it onto the first card's shadow */}
          <FadeUp delay={0.07}>
            <Card hover className="tilt-b -mt-2 h-full bg-deepgreen p-7 text-paper md:mt-0">
              <Tape className="tape-top" rot={4} />
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-2xl uppercase">Yearly</h3>
                <Sticker tone="bg-lime text-ink" className="-mr-1 -mt-1 shrink-0">2 months free</Sticker>
              </div>
              <p className="num mt-4 font-display text-5xl">
                70,000<span className="text-xl"> PKR</span>
                <span className="text-lg text-paper/60">/yr</span>
              </p>
              <p className="mt-2 text-[13px] font-bold text-lime">Same everything · pay once · relax for 12 months</p>
              <ul className="mt-5 space-y-2.5 text-[14px] font-medium text-paper/85">
                {["Everything in Monthly", "Priority WhatsApp support", "Locked-in price"].map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-paper bg-lime text-ink">
                      <Check size={11} strokeWidth={4} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href={bookKarWaLink("Hi BookKar! I want the yearly plan (70,000 PKR/yr) for my salon.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-lime mt-6 w-full"
              >
                Go Yearly
              </a>
            </Card>
          </FadeUp>
        </div>
        <FadeUp delay={0.1}>
          <Card className="tilt-a mt-6 flex flex-col items-start gap-3 bg-softpink p-5 sm:flex-row sm:items-center">
            <Tape tone="tape-lime" className="-top-3 right-8" rot={4} />
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white shadow-hardsm">
              <Banknote size={20} strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-[14px] font-bold">Setup: 10,000 PKR one-time for onboarding (we set up your services + page with you).</p>
              <p className="text-[13px] text-ink/70">Month to month. No contract. Cancel on WhatsApp — pay via JazzCash / Easypaisa / Bank.</p>
            </div>
          </Card>
        </FadeUp>
      </section>

      {/* ================= WHAT YOU GET ================= */}
      <section id="what-you-get" className="halftone-paper border-y-2 border-ink bg-deepgreen py-16 text-paper md:py-24">
        <div className="container-bk">
          <FadeUp>
            <span className="pill sticker-cut bg-lime text-ink" style={{ transform: "rotate(2deg)" }}>
              For salon owners
            </span>
            <h2 className="headline misprint-lime mt-4 text-4xl md:text-5xl">What you get</h2>
          </FadeUp>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: <CalendarCheck size={20} strokeWidth={2.5} />, t: "Today view", d: "All of today's bookings on one timeline, sorted by time.", tilt: "tilt-a" },
              { icon: <MessageCircle size={20} strokeWidth={2.5} />, t: "WhatsApp confirm", d: "Confirm, cancel or remind with one tap — wa.me deep links, no API needed.", tilt: "tilt-b" },
              { icon: <SlidersHorizontal size={20} strokeWidth={2.5} />, t: "Price changes in 30 seconds", d: "Edit any price or duration from your phone. Live instantly.", tilt: "tilt-c" },
              { icon: <InfinityIcon size={20} strokeWidth={2.5} />, t: "Unlimited bookings", d: "No per-booking fees. Ever.", tilt: "tilt-d" },
              { icon: <Link2 size={20} strokeWidth={2.5} />, t: "Your own link", d: "bookkar.pk/s/your-salon — works in your Instagram bio.", tilt: "tilt-e" },
              { icon: <LifeBuoy size={20} strokeWidth={2.5} />, t: "Support on WhatsApp", d: "Real humans in Lahore. Same-day replies.", tilt: "tilt-a" },
            ].map((f, i) => (
              <FadeUp key={f.t} delay={i * 0.05}>
                <div className={`flex gap-4 rounded-2xl border-2 border-paper/25 bg-paper/5 p-5 transition-colors hover:bg-paper/10 ${f.tilt}`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-paper bg-lime text-ink">{f.icon}</span>
                  <div>
                    <p className="font-display text-lg uppercase">{f.t}</p>
                    <p className="mt-1 text-[13px] text-paper/75">{f.d}</p>
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section id="faq" className="container-bk py-16 md:py-24">
        <FadeUp>
          <span className="pill sticker-cut bg-softpink text-ink" style={{ transform: "rotate(-2deg)" }}>
            FAQ
          </span>
          <h2 className="headline misprint mt-4 text-4xl md:text-5xl">Sawal? Jawab.</h2>
        </FadeUp>
        <div className="mt-10 max-w-3xl space-y-4">
          {[
            { q: "Do customers need an app?", a: "No. They open your link, pick a service and a time, done — right in the browser. No app, no account, no password." },
            { q: "How do I get paid?", a: "Customers pay you directly — cash, JazzCash or Easypaisa. BookKar charges only your monthly fee (7,000 PKR), paid by JazzCash/Easypaisa/Bank transfer." },
            { q: "Can I change prices?", a: "Yes — open your dashboard, tap the price, type the new one. It's live on your page in 30 seconds." },
            { q: "What if it doesn't work?", a: "Month to month. No contract. Cancel next month on WhatsApp and stop paying. We don't lock anyone in." },
          ].map((f, i) => (
            <FadeUp key={f.q} delay={i * 0.04}>
              <Card className={TILTS[i % 3]}>
                <button
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                >
                  <span className="text-[15px] font-extrabold">{f.q}</span>
                  <ChevronDown size={18} strokeWidth={3} className={`shrink-0 transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
                </button>
                {openFaq === i && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="px-5 pb-5 text-[14px] leading-relaxed text-ink/70">
                    {f.a}
                  </motion.p>
                )}
              </Card>
            </FadeUp>
          ))}
        </div>
      </section>

      {/* ================= FINAL CTA — editorial, left-aligned ================= */}
      <section className="halftone-paper border-t-2 border-ink bg-lime py-14">
        <div className="container-bk">
          <FadeUp>
            <Logo size="text-4xl" />
            <h2 className="headline misprint mt-4 max-w-2xl text-4xl md:text-6xl">
              Har booking. Bila call. <span className="inline-block rotate-[-1deg]">30 seconds.</span>
            </h2>
            <p className="mt-3 max-w-lg text-[14px] font-bold uppercase tracking-widest text-ink/60">
              Apna salon links — bookkar.pk/s/your-salon
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link to="/salons" className="btn-dark">
                <MapPin size={16} strokeWidth={3} /> Browse Salons
              </Link>
              <a
                href={bookKarWaLink("Hi BookKar! I want BookKar for my salon.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <MessageCircle size={16} strokeWidth={3} /> Get BookKar
              </a>
            </div>
          </FadeUp>
        </div>
      </section>

      <Footer />
    </div>
  );
}
