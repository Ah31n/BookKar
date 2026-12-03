import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, X, Phone, MessageCircle } from "lucide-react";
import { Card, Input, Select, Skeleton, Button, Label } from "@/components/ui/core";
import { StatusPill, EmptyState, FadeUp } from "@/components/bits";
import { useToast } from "@/components/Toast";
import { useOwner } from "./OwnerLayout";
import { dataApi, type Booking, type BookingStatus } from "@/lib/data";
import { humanDate, labelToMinutes, relativeDay, todayK } from "@/lib/time";
import { phoneDisplay, msgBookingConfirmed, waLink } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUSES: (BookingStatus | "all")[] = ["all", "pending", "confirmed", "cancelled", "done"];

export default function OwnerBookings() {
  const { salon } = useOwner();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [date, setDate] = useState<string>("all");

  const load = useCallback(() => {
    dataApi
      .listOwnerBookings({
        search: search.trim() || undefined,
        status,
        date,
      })
      .then(setBookings)
      .catch(() => setBookings([]));
  }, [search, status, date]);

  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0); // debounce typing
    return () => clearTimeout(t);
  }, [load, search]);

  const sorted = useMemo(
    () =>
      (bookings || [])
        .slice()
        .sort((a, b) => (a.date === b.date ? (labelToMinutes(a.time_slot) ?? 0) - (labelToMinutes(b.time_slot) ?? 0) : a.date < b.date ? 1 : -1)),
    [bookings]
  );

  const resendWa = (b: Booking) => {
    const msg = msgBookingConfirmed(salon.name, b.service_name, b.date, b.time_slot, b.customer_name);
    window.open(waLink(b.customer_phone, msg), "_blank");
    toast("WhatsApp opened ✓");
  };

  return (
    <div className="space-y-6">
      <FadeUp>
        <h1 className="headline text-3xl md:text-4xl">All Bookings</h1>
      </FadeUp>

      {/* filters */}
      <FadeUp delay={0.04}>
        <Card data-tour="tour-filters" className="grid gap-3 p-4 sm:grid-cols-[1fr,180px,180px,auto]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/60" />
            <Input className="pl-9" placeholder="Search name, phone, service…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search bookings" />
          </div>
          <div>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === "all" ? "All statuses" : s[0].toUpperCase() + s.slice(1)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Input type="date" className="num" value={date === "all" ? "" : date} min="2024-01-01" onChange={(e) => setDate(e.target.value || "all")} aria-label="Filter date" />
          </div>
          <div className="flex items-end">
            {date !== "all" && (
              <Button variant="ghost" size="sm" onClick={() => setDate("all")}>
                <X size={14} /> Clear date
              </Button>
            )}
          </div>
        </Card>
      </FadeUp>

      <p className="num text-[13px] font-extrabold uppercase tracking-widest text-ink/65">
        {bookings === null ? "Loading…" : `${sorted.length} booking${sorted.length === 1 ? "" : "s"}`}
      </p>

      {bookings === null ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState icon={<Search size={24} strokeWidth={2.5} />} title="No bookings found" sub="Try clearing the search or filters." />
      ) : (
        <div className="space-y-3">
          {sorted.map((b, i) => (
            <FadeUp key={b.id} delay={Math.min(i * 0.02, 0.2)}>
              <Card className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center", ["tilt-a", "tilt-c", "tilt-b"][i % 3])}>
                <div className="w-full shrink-0 sm:w-[130px]">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-ink/65">{relativeDay(b.date)}</p>
                  <p className="num font-display text-xl leading-tight">{b.time_slot}</p>
                  <p className="num text-[12px] font-semibold text-ink/70">{humanDate(b.date)}</p>
                </div>
                <div className="min-w-0 flex-1 sm:border-l-2 sm:border-dashed sm:border-ink/20 sm:pl-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[15px] font-extrabold">{b.customer_name}</p>
                    <StatusPill status={b.status} />
                  </div>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink/60">{b.service_name}</p>
                  <p className="num mt-0.5 text-[13px] font-semibold text-ink/70">
                    <Phone size={12} className="mr-1 inline" strokeWidth={2.5} />
                    {phoneDisplay(b.customer_phone)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <a href={`tel:${b.customer_phone.replace(/\D/g, "")}`} className="icon-btn" aria-label={`Call ${b.customer_name}`} title="Call">
                    <Phone size={15} strokeWidth={2.5} />
                  </a>
                  <button onClick={() => resendWa(b)} className="icon-btn bg-wa text-white" aria-label="Send WhatsApp message" title="WhatsApp">
                    <MessageCircle size={15} strokeWidth={2.5} />
                  </button>
                </div>
              </Card>
            </FadeUp>
          ))}
        </div>
      )}
      <p className="pb-2 text-[11px] font-bold uppercase tracking-widest text-ink/60">Showing bookings for {salon.name}</p>
    </div>
  );
}
