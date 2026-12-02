import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Store, Store as ActiveStore, CalendarCheck, Banknote, CreditCard, History } from "lucide-react";
import { Card, Select, Skeleton } from "@/components/ui/core";
import { StatusPill, FadeUp, Tape } from "@/components/bits";
import { dataApi, type AdminStats, type AdminLog, type BookingWithSalon, type Salon } from "@/lib/data";
import { pkr, phoneDisplay } from "@/lib/format";
import { humanDate, relativeDay } from "@/lib/time";
import { AdminSkeleton } from "./AdminLayout";
import { cn } from "@/lib/utils";

// printed ticket: torn edges + halftone ink dots + hard shadow following the silhouette
function StatCard({ icon, label, value, sub, tone, tilt }: { icon: React.ReactNode; label: string; value: string | number; sub?: string; tone: string; tilt: string }) {
  return (
    <div className={cn("torn-both ticket-shadow halftone-ink relative border-2 border-ink px-5 pb-6 pt-7", tone, tilt)}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/70">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink bg-white shadow-hardsm">{icon}</span>
      </div>
      <p className="num mt-2 font-display text-4xl leading-none">{value}</p>
      {sub && <p className="mt-1.5 text-[12px] font-bold text-ink/65">{sub}</p>}
    </div>
  );
}

function TrendChart({ trend }: { trend: { date: string; count: number }[] }) {
  const max = Math.max(1, ...trend.map((t) => t.count));
  return (
    <div className="flex h-20 items-end gap-1" role="img" aria-label="Bookings last 14 days">
      {trend.map((t) => (
        <div key={t.date} className="group relative flex-1">
          <div
            className={cn("w-full rounded-t-md border-2 border-ink transition-all group-hover:bg-brand", t.count > 0 ? "bg-lime" : "bg-paper")}
            style={{ height: `${Math.max(6, (t.count / max) * 76)}px` }}
            title={`${t.date}: ${t.count}`}
          />
        </div>
      ))}
    </div>
  );
}

export default function AdminHome() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [salons, setSalons] = useState<Salon[]>([]);
  const [bookings, setBookings] = useState<BookingWithSalon[] | null>(null);
  const [filterSalon, setFilterSalon] = useState<string>("all");
  const [logs, setLogs] = useState<AdminLog[]>([]);

  const loadBookings = useCallback(
    (salonId?: string) => {
      dataApi
        .adminRecentBookings(salonId && salonId !== "all" ? salonId : undefined)
        .then(setBookings)
        .catch(() => setBookings([]));
    },
    []
  );

  useEffect(() => {
    dataApi.adminStats().then(setStats).catch(() => setStats(null));
    dataApi.adminListSalons().then(setSalons).catch(() => {});
    dataApi.adminLogs().then(setLogs).catch(() => {});
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    loadBookings(filterSalon);
  }, [filterSalon, loadBookings]);

  if (!stats) {
    return <AdminSkeleton />;
  }

  return (
    <div className="space-y-6">
      <FadeUp>
        <h1 className="headline text-3xl md:text-4xl">Control Room</h1>
        <p className="text-[13px] font-semibold text-ink/70">Salons, payments aur bookings — sab ek jagah.</p>
      </FadeUp>

      {/* stats row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FadeUp>
          <StatCard icon={<Store size={16} strokeWidth={2.5} />} label="Total Salons" value={stats.totalSalons} sub="All time" tone="bg-white" tilt="tilt-a" />
        </FadeUp>
        <FadeUp delay={0.04}>
          <StatCard icon={<ActiveStore size={16} strokeWidth={2.5} />} label="Active Salons" value={stats.activeSalons} sub={`${stats.paidActiveSalons} paying`} tone="bg-lime" tilt="tilt-b" />
        </FadeUp>
        <FadeUp delay={0.08}>
          <StatCard icon={<CalendarCheck size={16} strokeWidth={2.5} />} label="Bookings This Month" value={stats.bookingsThisMonth} sub="Last 14 days below" tone="bg-white" tilt="tilt-c" />
        </FadeUp>
        <FadeUp delay={0.12}>
          <StatCard icon={<Banknote size={16} strokeWidth={2.5} />} label="Monthly Revenue" value={pkr(stats.monthlyRevenue)} sub="Active paid salons × 7,000 PKR" tone="bg-softpink" tilt="tilt-d" />
        </FadeUp>
      </div>

      {/* trend + top salons */}
      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <FadeUp delay={0.14}>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg uppercase">Bookings · last 14 days</h2>
              <span className="pill bg-paper text-ink">{stats.bookingsTrend.reduce((a, b) => a + b.count, 0)} total</span>
            </div>
            <div className="mt-4">
              <TrendChart trend={stats.bookingsTrend} />
              <div className="num mt-1.5 flex justify-between text-[10px] font-bold text-ink/60">
                <span>{stats.bookingsTrend[0]?.date.slice(5)}</span>
                <span>Today</span>
              </div>
            </div>
          </Card>
        </FadeUp>
        <FadeUp delay={0.16}>
          <Card className="p-5">
            <h2 className="font-display text-lg uppercase">Top salons this month</h2>
            {stats.topSalons.length === 0 ? (
              <p className="mt-3 text-[13px] text-ink/65">No bookings yet this month.</p>
            ) : (
              <ol className="mt-3 space-y-2">
                {stats.topSalons.map((s, i) => (
                  <li key={s.name} className="flex items-center gap-3">
                    <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime text-[11px] font-extrabold">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{s.name}</span>
                    <span className="num text-[13px] font-extrabold text-ink/60">{s.c}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </FadeUp>
      </div>

      {/* bookings overview */}
      <FadeUp delay={0.18}>
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg uppercase">Bookings overview</h2>
            <Select className="w-auto min-w-[200px]" value={filterSalon} onChange={(e) => setFilterSalon(e.target.value)} aria-label="Filter by salon">
              <option value="all">All salons</option>
              {salons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          {bookings === null ? (
            <div className="mt-4 space-y-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <p className="mt-4 text-[13px] text-ink/65">No bookings found for this filter.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {bookings.slice(0, 15).map((b, idx) => (
                <div key={b.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border-2 border-ink bg-paper px-3.5 py-2.5", ["tilt-a", "tilt-c", "tilt-b"][idx % 3])}>
                  <div className="w-[110px] shrink-0">
                    <p className="num text-[13px] font-extrabold">{b.time_slot}</p>
                    <p className="num text-[11px] font-semibold text-ink/65">{relativeDay(b.date)} · {humanDate(b.date)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold">
                      {b.customer_name} <span className="font-semibold text-ink/65">· {b.service_name}</span>
                    </p>
                    <p className="num text-[12px] font-semibold text-ink/70">{phoneDisplay(b.customer_phone)}</p>
                  </div>
                  {b.salon_slug ? (
                    <Link to={`/s/${b.salon_slug}`} className="pill bg-softpink text-ink hover:bg-brand hover:text-white" title="View salon page">
                      {b.salon_name}
                    </Link>
                  ) : (
                    <span className="pill bg-softpink text-ink">{b.salon_name}</span>
                  )}
                  <StatusPill status={b.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </FadeUp>

      {/* payment method info + logs */}
      <div className="grid gap-4 lg:grid-cols-2">
        <FadeUp delay={0.2}>
          <Card className="tilt-c h-full p-5">
            <Tape className="tape-top" rot={-3} />
            <h2 className="font-display text-lg uppercase">
              <CreditCard size={16} strokeWidth={2.5} className="mr-2 inline -translate-y-0.5" />
              Payment method (manual)
            </h2>
            <p className="mt-2 text-[13px] font-semibold leading-relaxed text-ink/70">
              Payment Method: JazzCash 03xx-xxxxxxx / Easypaisa / Bank Transfer — Raast ID
            </p>
            <p className="mt-2 text-[12px] text-ink/65">
              Salons send the screenshot on WhatsApp; you verify it here and tap <b>Mark Paid</b>. Monthly 7,000 PKR · Setup 10,000 PKR one-time (tracked in notes).
            </p>
          </Card>
        </FadeUp>
        <FadeUp delay={0.22}>
          <Card className="tilt-b h-full p-5">
            <Tape tone="tape-lime" className="tape-top" rot={3} />
            <h2 className="font-display text-lg uppercase">
              <History size={16} strokeWidth={2.5} className="mr-2 inline -translate-y-0.5" />
              Admin log
            </h2>
            {logs.length === 0 ? (
              <p className="mt-3 text-[13px] text-ink/65">No actions yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {logs.slice(0, 8).map((l) => (
                  <li key={l.id} className="flex gap-3 text-[13px]">
                    <span className="pill bg-paper shrink-0 text-ink">{l.admin_action}</span>
                    <span className="min-w-0 flex-1 text-ink/70">{l.note}</span>
                    <span className="num shrink-0 text-[11px] text-ink/60">{new Date(l.created_at).toLocaleDateString("en-GB")}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </FadeUp>
      </div>
    </div>
  );
}
