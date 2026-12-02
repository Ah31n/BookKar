import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Link2, MousePointerClick, MessageCircle, Check, CalendarCheck, Banknote,
  Infinity as InfinityIcon, SlidersHorizontal, LifeBuoy, ChevronDown, MapPin, ArrowRight,
} from "lucide-react";
import { PublicNav, Footer, bookKarWaLink } from "@/components/chrome";
import { FadeUp, Tape, Sticker, Logo } from "@/components/bits";
import { Card, Skeleton, Button } from "@/components/ui/core";
import { dataApi, type SalonCard } from "@/lib/data";
import { pkr } from "@/lib/format";

const MARQUEE = ["NO MISSED CALLS", "BOOK IN 30 SECONDS", "WHATSAPP CONFIRMED", "CANCEL ANYTIME"];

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
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-wa px-3 py-0.5 text-white">
                      <MessageCircle size={14} strokeWidth={3} /> WhatsApp Confirmed
                    </span>
                  </>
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

function HeroCards() {
  return (
    <div className="relative mx-auto h-[300px] w-full max-w-[420px] md:h-[380px]">
      {/* main booking card */}
      <motion.div
        className="card-bk absolute left-0 top-6 w-[240px] p-4 md:w-[260px]"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Tape className="tape-top" rot={-3} />
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-ink/50">Live booking</span>
          <span className="pill bg-lime text-ink" style={{ transform: "rotate(2deg)" }}>
            Confirmed
          </span>
        </div>
        <p className="font-display text-xl uppercase">Ayesha</p>
        <p className="mt-1 text-[14px] font-bold">Haircut · Glow Salon</p>
        <p className="num mt-2 text-[13px] font-semibold text-ink/70">Today, 2:00 PM · DHA Phase 5</p>
        <div className="mt-3 flex items-center gap-1.5 rounded-xl border-2 border-ink bg-wa/10 px-2.5 py-1.5 text-[12px] font-bold text-deepgreen">
          <MessageCircle size={13} strokeWidth={3} /> "Hi Glow Salon, I want a haircut…"
        </div>
      </motion.div>

      {/* slot locked card */}
      <motion.div
        className="card-bk absolute right-0 top-0 w-[190px] rotate-3 bg-lime p-3.5 md:top-8"
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
      >
        <p className="text-[11px] font-extrabold uppercase tracking-widest">Slot locked</p>
        <p className="num font-display text-2xl">02:00 PM</p>
        <p className="text-[12px] font-bold">Taken · next slot 02:45</p>
      </motion.div>

      {/* money card */}
      <motion.div
        className="card-bk absolute bottom-2 right-2 w-[210px] -rotate-2 bg-softpink p-3.5"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 1.1 }}
      >
        <Tape tone="tape-lime" className="-top-2.5 right-6" rot={4} />
        <p className="text-[11px] font-extrabold uppercase tracking-widest">This week</p>
        <p className="num font-display text-3xl leading-none">18</p>
        <p className="text-[12px] font-bold">bookings · 0 missed calls</p>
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

      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden border-b-2 border-ink bg-deepgreen text-paper">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle at 20% 30%, #D9FF3D 0, transparent 40%), radial-gradient(circle at 80% 70%, #FF5400 0, transparent 45%)",
          }}
        />
        <div className="container-bk grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <FadeUp>
              <span className="pill bg-brand text-white" style={{ transform: "rotate(-2deg)" }}>
                ⚡ For salons in Lahore
              </span>
            </FadeUp>
            <FadeUp delay={0.05}>
              <h1 className="headline mt-5 text-[44px] sm:text-[56px] md:text-[64px]">
                Your salon,
                <br />
                booked while
                <br />
                you{" "}
                <span className="relative inline-block">
                  work
                  <span className="absolute -bottom-1 left-0 h-3 w-full bg-brand" aria-hidden />
                </span>
                .
              </h1>
            </FadeUp>
            <FadeUp delay={0.1}>
              <p className="mt-5 max-w-md text-[16px] font-medium leading-relaxed text-paper/85">
                Customers book in 30 seconds from your Instagram bio. No missed calls. No app download.
              </p>
            </FadeUp>
            <FadeUp delay={0.15}>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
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
              </div>
            </FadeUp>
            <FadeUp delay={0.2}>
              <p className="mt-4 text-[12px] font-bold uppercase tracking-widest text-paper/50">
                Setup 10,000 PKR one-time · Month to month · کہیں سے بھی بک کریں
              </p>
            </FadeUp>
          </div>
          <FadeUp delay={0.15}>
            <HeroCards />
          </FadeUp>
        </div>
      </section>

      {/* ================= MARQUEE ================= */}
      <MarqueeStrip />

      {/* ================= HOW IT WORKS ================= */}
      <section className="container-bk py-16 md:py-24">
        <FadeUp>
          <span className="pill bg-softpink" style={{ transform: "rotate(-2deg)" }}>
            How it works
          </span>
          <h2 className="headline mt-4 text-4xl md:text-5xl">3 steps. Zero phone calls.</h2>
        </FadeUp>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", icon: <Link2 size={22} strokeWidth={2.5} />, title: "Share your link in bio", text: "You get bookkar.pk/s/your-salon. Put it in your Instagram bio. Done.", tone: "bg-white" },
            { n: "02", icon: <MousePointerClick size={22} strokeWidth={2.5} />, title: "Customer picks service + time", text: "They tap a service, pick a free slot, enter name + phone. No app, no account.", tone: "bg-lime" },
            { n: "03", icon: <MessageCircle size={22} strokeWidth={2.5} />, title: "You confirm on WhatsApp", text: "Booking lands in your dashboard. One tap opens WhatsApp to confirm.", tone: "bg-softpink" },
          ].map((s, i) => (
            <FadeUp key={s.n} delay={i * 0.06}>
              <Card hover className={`h-full p-6 ${s.tone === "bg-white" ? "" : ""}`}>
                <Tape tone={i === 1 ? "tape-pink" : i === 2 ? "tape-lime" : ""} className="tape-top" rot={i % 2 === 0 ? -3 : 3} />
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
      <section className="border-y-2 border-ink bg-white/40 py-16 md:py-24">
        <div className="container-bk">
          <FadeUp>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="pill bg-lime" style={{ transform: "rotate(1deg)" }}>
                  Live demos
                </span>
                <h2 className="headline mt-4 text-4xl md:text-5xl">Try it like a customer</h2>
              </div>
              <Link to="/salons" className="btn-secondary btn-sm">
                All salons <ArrowRight size={14} strokeWidth={3} />
              </Link>
            </div>
          </FadeUp>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {salons === null
              ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-56" />)
              : salons.map((s, i) => (
                  <FadeUp key={s.id} delay={i * 0.06}>
                    <Link to={`/s/${s.slug}`} className="block" aria-label={`Book at ${s.name}`}>
                      <Card hover className="overflow-hidden">
                        <div className="relative flex h-24 items-end p-4" style={{ background: s.photo_color }}>
                          <span className="pill bg-white text-ink" style={{ transform: "rotate(-2deg)" }}>
                            {s.area}
                          </span>
                          {s.is_paid ? null : (
                            <span className="pill absolute right-3 top-3 bg-[#FFD84D]">Paused</span>
                          )}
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
        </div>
      </section>

      {/* ================= PRICING ================= */}
      <section id="pricing" className="container-bk py-16 md:py-24">
        <FadeUp>
          <span className="pill bg-brand text-white" style={{ transform: "rotate(-2deg)" }}>
            Pricing
          </span>
          <h2 className="headline mt-4 text-4xl md:text-5xl">One price. Sab kuch included.</h2>
        </FadeUp>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <FadeUp>
            <Card hover className="peeled h-full p-7">
              <Tape className="tape-top" rot={-2} />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl uppercase">Monthly</h3>
                <Sticker tone="bg-lime">Popular</Sticker>
              </div>
              <p className="num mt-4 font-display text-5xl">
                7,000<span className="text-xl"> PKR</span>
                <span className="text-lg text-ink/50">/mo</span>
              </p>
              <ul className="mt-5 space-y-2.5 text-[14px] font-medium">
                {["Your own booking page + link", "Unlimited bookings", "Change prices anytime", "WhatsApp confirmations", "Support on WhatsApp"].map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink bg-lime">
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
          <FadeUp delay={0.07}>
            <Card hover className="h-full bg-deepgreen p-7 text-paper">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl uppercase">Yearly</h3>
                <Sticker tone="bg-lime text-ink">2 months free</Sticker>
              </div>
              <p className="num mt-4 font-display text-5xl">
                70,000<span className="text-xl"> PKR</span>
                <span className="text-lg text-paper/60">/yr</span>
              </p>
              <p className="mt-2 text-[13px] font-bold text-lime">Same everything · pay once · relax for 12 months</p>
              <ul className="mt-5 space-y-2.5 text-[14px] font-medium text-paper/85">
                {["Everything in Monthly", "Priority WhatsApp support", "Locked-in price"].map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-paper bg-lime text-ink">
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
          <Card className="mt-6 flex flex-col items-start gap-3 border-ink bg-softpink p-5 sm:flex-row sm:items-center">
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
      <section className="border-y-2 border-ink bg-deepgreen py-16 text-paper md:py-24">
        <div className="container-bk">
          <FadeUp>
            <span className="pill bg-lime text-ink" style={{ transform: "rotate(1deg)" }}>
              For salon owners
            </span>
            <h2 className="headline mt-4 text-4xl md:text-5xl">What you get</h2>
          </FadeUp>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: <CalendarCheck size={20} strokeWidth={2.5} />, t: "Today view", d: "All of today's bookings on one timeline, sorted by time." },
              { icon: <MessageCircle size={20} strokeWidth={2.5} />, t: "WhatsApp confirm", d: "Confirm, cancel or remind with one tap — wa.me deep links, no API needed." },
              { icon: <SlidersHorizontal size={20} strokeWidth={2.5} />, t: "Price changes in 30 seconds", d: "Edit any price or duration from your phone. Live instantly." },
              { icon: <InfinityIcon size={20} strokeWidth={2.5} />, t: "Unlimited bookings", d: "No per-booking fees. Ever." },
              { icon: <Link2 size={20} strokeWidth={2.5} />, t: "Your own link", d: "bookkar.pk/s/your-salon — works in your Instagram bio." },
              { icon: <LifeBuoy size={20} strokeWidth={2.5} />, t: "Support on WhatsApp", d: "Real humans in Lahore. Same-day replies." },
            ].map((f, i) => (
              <FadeUp key={f.t} delay={i * 0.05}>
                <div className="flex gap-4 rounded-2xl border-2 border-paper/25 bg-paper/5 p-5 transition-colors hover:bg-paper/10">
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
      <section className="container-bk py-16 md:py-24">
        <FadeUp>
          <span className="pill bg-softpink" style={{ transform: "rotate(-1deg)" }}>
            FAQ
          </span>
          <h2 className="headline mt-4 text-4xl md:text-5xl">Sawal? Jawab.</h2>
        </FadeUp>
        <div className="mx-auto mt-10 max-w-3xl space-y-4">
          {[
            { q: "Do customers need an app?", a: "No. They open your link, pick a service and a time, done — right in the browser. No app, no account, no password." },
            { q: "How do I get paid?", a: "Customers pay you directly — cash, JazzCash or Easypaisa. BookKar charges only your monthly fee (7,000 PKR), paid by JazzCash/Easypaisa/Bank transfer." },
            { q: "Can I change prices?", a: "Yes — open your dashboard, tap the price, type the new one. It's live on your page in 30 seconds." },
            { q: "What if it doesn't work?", a: "Month to month. No contract. Cancel next month on WhatsApp and stop paying. We don't lock anyone in." },
          ].map((f, i) => (
            <FadeUp key={f.q} delay={i * 0.04}>
              <Card className="overflow-hidden">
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

      {/* ================= FINAL CTA ================= */}
      <section className="border-t-2 border-ink bg-lime py-14">
        <div className="container-bk flex flex-col items-center text-center">
          <Logo size="text-4xl" />
          <h2 className="headline mt-4 text-3xl md:text-5xl">Har booking. Bila call. 30 seconds.</h2>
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
        </div>
      </section>

      <Footer />
    </div>
  );
}
