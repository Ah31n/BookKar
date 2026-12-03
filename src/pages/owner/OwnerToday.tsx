import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X, CheckCheck, MessageCircle, Phone, CalendarDays, Inbox } from "lucide-react";
import { useOwner } from "./OwnerLayout";
import { Card, Skeleton, Button } from "@/components/ui/core";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { StatusPill, EmptyState, FadeUp, Tape } from "@/components/bits";
import { useToast } from "@/components/Toast";
import { dataApi, type Booking, type BookingStatus } from "@/lib/data";
import { labelToMinutes, longDate } from "@/lib/time";
import { phoneDisplay, msgBookingConfirmed, msgBookingCancelled, msgServiceDone, waLink } from "@/lib/format";
import { cn } from "@/lib/utils";

const FILTERS: { key: "all" | BookingStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "done", label: "Done" },
];

// printed ticket with torn edges — hard drop-shadow follows the torn silhouette
function StatMini({ label, value, tone, tilt, tape }: { label: string; value: number | string; tone: string; tilt: string; tape?: boolean }) {
  return (
    <div className={cn("torn-both ticket-shadow flex-1 border-2 border-ink px-4 pb-5 pt-6", tone, tilt)}>
      {tape && <Tape className="-top-2 left-1/2 -ml-10" rot={-3} />}
      <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/70">{label}</p>
      <p className="num mt-1 font-display text-3xl leading-none">{value}</p>
    </div>
  );
}

export default function OwnerToday() {
  const { salon, stats, today } = useOwner();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [dialog, setDialog] = useState<{ booking: Booking; action: "confirm" | "cancel" | "done" } | null>(null);

  const load = useCallback(() => {
    dataApi
      .listOwnerBookings({ scope: "today" })
      .then(setBookings)
      .catch(() => setBookings([]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sorted = useMemo(
    () =>
      (bookings || [])
        .slice()
        .sort((a, b) => (labelToMinutes(a.time_slot) ?? 0) - (labelToMinutes(b.time_slot) ?? 0))
        .filter((b) => filter === "all" || b.status === filter),
    [bookings, filter]
  );

  const setStatus = async (b: Booking, status: BookingStatus) => {
    try {
      await dataApi.updateBookingStatus(b.id, status);
      toast(
        status === "confirmed" ? "Confirmed ✓" : status === "cancelled" ? "Cancelled" : "Marked done ✓"
      );
      load();
    } catch (e: any) {
      toast(e?.message || "Failed", "error");
    }
  };

  const dialogMsg = dialog
    ? dialog.action === "confirm"
      ? msgBookingConfirmed(salon.name, dialog.booking.service_name, dialog.booking.date, dialog.booking.time_slot, dialog.booking.customer_name)
      : dialog.action === "done"
        ? msgServiceDone(salon.name, dialog.booking.service_name, dialog.booking.customer_name)
        : msgBookingCancelled(salon.name, dialog.booking.service_name, dialog.booking.date, dialog.booking.time_slot, dialog.booking.customer_name)
    : "";

  return (
    <div className="space-y-6">
      <FadeUp>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="headline text-3xl md:text-4xl">Today</h1>
            <p className="num text-[14px] font-semibold text-ink/60">{longDate(today)}</p>
          </div>
          <div className="flex gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "min-h-[40px] rounded-full border-2 border-ink px-4 py-1.5 text-[12px] font-extrabold uppercase tracking-wide transition-all active:scale-95",
                  filter === f.key ? "bg-ink text-paper shadow-hardsm" : "bg-white hover:bg-paper"
                )}
                aria-pressed={filter === f.key}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </FadeUp>

      {/* stats mini */}
      <FadeUp delay={0.05}>
        <div data-tour="tour-stats" className="flex flex-col gap-3 sm:flex-row">
          <StatMini label="Today's bookings" value={stats.today} tone="bg-white" tilt="tilt-a" />
          <StatMini label="This week" value={stats.week} tone="bg-softpink" tilt="tilt-b" tape />
          <StatMini label="Pending" value={stats.pending} tone="bg-lime" tilt="tilt-c" />
        </div>
      </FadeUp>

      {/* timeline */}
      <div data-tour="tour-timeline">
      {bookings === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Inbox size={26} strokeWidth={2.5} />}
          title={filter === "all" ? "No bookings today" : `No ${filter} bookings today`}
          sub="Share your booking link on Instagram — bookings show up here instantly."
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {sorted.map((b, i) => (
              <motion.div
                key={b.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2, delay: Math.min(i * 0.03, 0.15) }}
              >
                <Card className={cn(["tilt-a", "tilt-c", "tilt-b"][i % 3])}>
                  <Tape tone={i % 2 ? "tape-pink" : ""} className={i % 2 ? "-top-3 right-8" : "-top-3 left-8"} rot={i % 2 ? 4 : -3} />
                  <div className="flex flex-col gap-3 p-4 pt-5 sm:flex-row sm:items-center">
                    {/* time */}
                    <div className="flex w-full shrink-0 items-center gap-3 sm:w-[120px] sm:flex-col sm:items-start sm:gap-0">
                      <p className="num font-display text-2xl leading-none">{b.time_slot}</p>
                      <StatusPill status={b.status} className="sm:hidden" />
                    </div>

                    <div className="min-w-0 flex-1 border-l-0 sm:border-l-2 sm:border-dashed sm:border-ink/20 sm:pl-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[16px] font-extrabold">{b.customer_name}</p>
                        <StatusPill status={b.status} className="hidden sm:inline-flex" />
                      </div>
                      <p className="mt-0.5 text-[13px] font-semibold text-ink/60">
                        {b.service_name}
                        {b.notes ? <span className="font-medium text-ink/60"> · 📝 {b.notes}</span> : null}
                      </p>
                      <p className="num mt-0.5 text-[13px] font-semibold text-ink/70">
                        <Phone size={12} className="mr-1 inline" strokeWidth={2.5} />
                        {phoneDisplay(b.customer_phone)}
                      </p>
                    </div>

                    {/* actions */}
                    <div className="flex shrink-0 items-center gap-2">
                      <a href={`tel:${b.customer_phone.replace(/\D/g, "")}`} className="icon-btn" aria-label={`Call ${b.customer_name}`} title="Call">
                        <Phone size={15} strokeWidth={2.5} />
                      </a>
                      {b.status === "pending" && (
                        <>
                          <button onClick={() => setDialog({ booking: b, action: "confirm" })} className="btn-lime btn-sm" title="Confirm booking">
                            <Check size={14} strokeWidth={4} /> Confirm
                          </button>
                          <button onClick={() => setDialog({ booking: b, action: "cancel" })} className="btn-ghost btn-sm border-[#B3261E] text-[#B3261E]" title="Cancel booking">
                            <X size={14} strokeWidth={4} /> Cancel
                          </button>
                        </>
                      )}
                      {b.status === "confirmed" && (
                        <>
                          <button onClick={() => setDialog({ booking: b, action: "cancel" })} className="btn-ghost btn-sm border-[#B3261E] text-[#B3261E]" title="Cancel booking">
                            <X size={14} strokeWidth={3} />
                          </button>
                          <button onClick={() => setDialog({ booking: b, action: "done" })} className="btn-secondary btn-sm" title="Mark done">
                            <CheckCheck size={14} strokeWidth={3} /> Done
                          </button>
                        </>
                      )}
                      {(b.status === "done" || b.status === "cancelled") && (
                        <span className="text-[12px] font-bold uppercase tracking-wider text-ink/60">No actions</span>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      </div>

      {/* WhatsApp preview dialog */}
      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogTitle>
            {dialog?.action === "confirm" ? "Confirm booking?" : dialog?.action === "done" ? "Mark done?" : "Cancel booking?"}
          </DialogTitle>
          <DialogDescription>
            {dialog?.action === "confirm"
              ? `${dialog?.booking.customer_name} · ${dialog?.booking.service_name} · ${dialog?.booking.time_slot}`
              : dialog?.action === "done"
                ? `${dialog?.booking.customer_name} · ${dialog?.booking.service_name} — slip goes grey. The slot stays blocked for today.`
                : "The time slot frees up immediately for other customers."}
          </DialogDescription>
          <div className="mt-4 rounded-xl border-2 border-ink bg-wa/10 p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/65">WhatsApp message preview</p>
            <p className="mt-2 rounded-2xl rounded-tl-sm border-2 border-ink bg-white px-3.5 py-2.5 text-[13px] font-medium leading-relaxed">{dialogMsg}</p>
          </div>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <button
              onClick={async () => {
                if (!dialog) return;
                window.open(waLink(dialog.booking.customer_phone, dialogMsg), "_blank");
                await setStatus(dialog.booking, dialog.action === "confirm" ? "confirmed" : dialog.action === "done" ? "done" : "cancelled");
                setDialog(null);
              }}
              className={cn("w-full", dialog?.action === "cancel" ? "btn-ghost border-[#B3261E] bg-[#FF8A80] text-white" : "btn-wa")}
            >
              <MessageCircle size={15} strokeWidth={3} />{" "}
              {dialog?.action === "confirm" ? "Confirm + WhatsApp" : dialog?.action === "done" ? "Done + WhatsApp" : "Cancel + WhatsApp"}
            </button>
            <Button
              variant="secondary"
              className="w-full"
              onClick={async () => {
                if (!dialog) return;
                await setStatus(dialog.booking, dialog.action === "confirm" ? "confirmed" : dialog.action === "done" ? "done" : "cancelled");
                setDialog(null);
              }}
            >
              {dialog?.action === "confirm" ? "Confirm only" : dialog?.action === "done" ? "Just mark done" : "Just cancel"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
