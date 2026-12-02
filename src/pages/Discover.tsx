import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, SearchX, MessageCircle } from "lucide-react";
import { PublicNav, Footer, bookKarWaLink } from "@/components/chrome";
import { FadeUp, Stagger, StaggerItem, RatingBadge, EmptyState } from "@/components/bits";
import { Card, Skeleton } from "@/components/ui/core";
import { dataApi, type SalonCard } from "@/lib/data";
import { pkr } from "@/lib/format";
import { AREAS, CATEGORIES } from "@/lib/time";
import { cn } from "@/lib/utils";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "min-h-[40px] rounded-full border-2 border-ink px-4 py-1.5 text-[13px] font-extrabold uppercase tracking-wide transition-all active:scale-95",
        active ? "bg-ink text-paper shadow-hardsm" : "bg-white text-ink hover:bg-paper"
      )}
      aria-pressed={active}
    >
      {children}
    </button>
  );
}

export default function Discover() {
  const [salons, setSalons] = useState<SalonCard[] | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);

  useEffect(() => {
    dataApi
      .listSalons()
      .then(setSalons)
      .catch(() => setSalons([]));
  }, []);

  const filtered = useMemo(() => {
    let out = salons || [];
    if (area) out = out.filter((s) => s.area === area);
    if (category) out = out.filter((s) => s.categories.includes(category));
    return out;
  }, [salons, area, category]);

  return (
    <div className="min-h-screen">
      <PublicNav />

      <section className="halftone-paper nav-safe-top border-b-2 border-ink bg-deepgreen text-paper">
        <div className="container-bk py-10 md:py-14">
          <FadeUp>
            <span className="pill bg-lime text-ink" style={{ transform: "rotate(-2deg)" }}>
              {salons ? `${salons.length} salons live` : "Loading…"}
            </span>
            <h1 className="headline mt-4 text-4xl md:text-6xl">Book. Best salon. Abhi.</h1>
            <p className="mt-3 max-w-lg text-[15px] font-medium text-paper/80">
              Real salons across Lahore. Pick one, pick a time — 30 seconds, no calls.
            </p>
          </FadeUp>
        </div>
      </section>

      <section className="container-bk py-8">
        <FadeUp>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/50">Area</span>
              <Chip active={area === null} onClick={() => setArea(null)}>
                All
              </Chip>
              {AREAS.map((a) => (
                <Chip key={a} active={area === a} onClick={() => setArea(a)}>
                  {a}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/50">Service</span>
              <Chip active={category === null} onClick={() => setCategory(null)}>
                All
              </Chip>
              {CATEGORIES.map((c) => (
                <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
                  {c}
                </Chip>
              ))}
            </div>
          </div>
        </FadeUp>

        <div className="mt-8">
          {salons === null ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-56" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            salons.length === 0 ? (
              <EmptyState
                icon={<SearchX size={26} strokeWidth={2.5} />}
                title="No salons live yet"
                sub="New salons join every week — salons ko BookKar par le aayein."
                action={
                  <a
                    href={bookKarWaLink("Hi BookKar! I want BookKar for my salon.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-wa"
                  >
                    <MessageCircle size={16} strokeWidth={3} /> WhatsApp Us
                  </a>
                }
              />
            ) : (
              <EmptyState
                icon={<SearchX size={26} strokeWidth={2.5} />}
                title="No salons here yet"
                sub="Try another area or service — new salons join every week."
                action={
                  <button
                    className="btn-secondary btn-sm"
                    onClick={() => {
                      setArea(null);
                      setCategory(null);
                    }}
                  >
                    Clear filters
                  </button>
                }
              />
            )
          ) : (
            <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((s) => (
                <StaggerItem key={s.id}>
                  <Link to={`/s/${s.slug}`} className="block h-full" aria-label={`Book at ${s.name}, ${s.area}`}>
                    <Card hover className={cn("flex h-full flex-col overflow-hidden", ["tilt-a", "tilt-c", "tilt-b", "tilt-e", "tilt-d"][salons.indexOf(s) % 5])}>
                      <div className="relative flex h-28 items-end justify-between p-4" style={{ background: s.photo_color }}>
                        <div className="halftone-paper pointer-events-none absolute inset-0" aria-hidden />
                        <span className="pill relative bg-white text-ink" style={{ transform: "rotate(-2deg)" }}>
                          <MapPin size={11} strokeWidth={3} /> {s.area}
                        </span>
                        <RatingBadge rating={s.rating} className="bg-lime text-ink" />
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h2 className="font-display text-2xl uppercase">{s.name}</h2>
                        <p className="mt-1 line-clamp-2 text-[13px] text-ink/60">{s.address}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {s.categories.map((c) => (
                            <span key={c} className="pill bg-paper text-ink">
                              {c}
                            </span>
                          ))}
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-ink/20 pt-3">
                          <span className="text-[13px] font-bold">
                            {s.services_count} services · from <span className="num">{s.from_price ? pkr(s.from_price) : "—"}</span>
                          </span>
                          <span className="btn-primary btn-sm pointer-events-none">Book</span>
                        </div>
                      </div>
                    </Card>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </div>
      </section>

      <div className="mt-8">
        <Footer />
      </div>
    </div>
  );
}
