import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  CalendarDays, ClipboardList, Scissors, Settings as SettingsIcon, Share2, ExternalLink, LogOut, Scissors as SalonIcon, MessageCircle, HelpCircle,
} from "lucide-react";
import OwnerTour, { startOwnerTour } from "@/components/OwnerTour";
import PaymentWall from "./PaymentWall";
import { Logo, Tape } from "@/components/bits";
import { Card, Skeleton } from "@/components/ui/core";
import { useToast } from "@/components/Toast";
import { bookKarWaLink } from "@/components/chrome";
import { useAuth } from "@/lib/auth";
import { dataApi, type OwnerStats, type Salon } from "@/lib/data";
import { longDate, todayK } from "@/lib/time";
import { cn } from "@/lib/utils";

interface OwnerCtxValue {
  salon: Salon;
  stats: OwnerStats;
  today: string;
  reload: () => Promise<void>;
}

const OwnerCtx = createContext<OwnerCtxValue | null>(null);
export const useOwner = () => useContext(OwnerCtx)!;

const NAV = [
  { to: "/owner", end: true, label: "Today", icon: CalendarDays },
  { to: "/owner/bookings", label: "Bookings", icon: ClipboardList },
  { to: "/owner/services", label: "Services", icon: Scissors },
  { to: "/owner/settings", label: "Settings", icon: SettingsIcon },
];

export default function OwnerLayout() {
  const [data, setData] = useState<OwnerCtxValue | null>(null);
  const [error, setError] = useState(false);
  const { session, signOut } = useAuth();
  const { toast } = useToast();
  const nav = useNavigate();

  const load = useCallback(async () => {
    try {
      const d = await dataApi.getOwnerSalon();
      setData({ ...d, reload: load });
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const reload = useCallback(async () => {
    await load();
  }, [load]);

  const shareLink = async () => {
    const url = `${window.location.origin}/s/${data?.salon.slug ?? ""}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("My link copied ✓");
    } catch {
      toast("Could not copy link", "error");
    }
  };

  const logout = async () => {
    await signOut();
    nav("/login");
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <Card className="max-w-sm p-6 text-center">
          <Tape className="tape-top" rot={-3} />
          <SalonIcon size={28} className="mx-auto text-brand" />
          <h2 className="headline mt-3 text-2xl">No salon assigned yet</h2>
          <p className="mt-2 text-[14px] font-semibold text-ink/70">Contact BookKar on WhatsApp to get your salon set up.</p>
          <a
            href={bookKarWaLink("Hi BookKar! My account has no salon assigned yet. My email: " + (session?.email || ""))}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-wa mt-4 w-full"
          >
            <MessageCircle size={15} strokeWidth={3} /> Contact BookKar on WhatsApp
          </a>
          <button onClick={logout} className="btn-secondary mt-3 w-full">
            Logout
          </button>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container-bk py-8">
        <Skeleton className="h-24" />
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="mt-6 h-64" />
      </div>
    );
  }

  const { salon, stats, today } = data;
  const paused = !salon.is_active || !salon.is_paid;

  return (
    <OwnerCtx.Provider value={{ salon, stats, today, reload }}>
      <div className="min-h-screen bg-paper pb-24 lg:pb-10">
        {/* top bar */}
        <header className="halftone-paper border-b-2 border-ink bg-deepgreen text-paper">
          <div className="container-bk py-5">
            <div data-tour="tour-header" className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link to="/" aria-label="BookKar home">
                  <Logo light size="text-lg" />
                </Link>
                <span className="hidden h-6 w-0.5 bg-paper/30 sm:block" />
                <div>
                  <p className="font-display text-xl uppercase leading-tight sm:text-2xl">{salon.name}</p>
                  <p className="num text-[12px] font-semibold text-paper/70">{longDate(today)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn("pill", paused ? "bg-[#FFD84D] text-ink" : "bg-lime text-ink")}
                  style={{ transform: "rotate(-1deg)" }}
                >
                  {paused ? "Paused" : "Active"}
                </span>
                <button onClick={shareLink} className="btn-secondary btn-sm">
                  <Share2 size={14} strokeWidth={3} /> Share My Link
                </button>
                <Link to={`/s/${salon.slug}`} target="_blank" className="btn-lime btn-sm">
                  <ExternalLink size={14} strokeWidth={3} /> View My Page
                </Link>
                <button onClick={startOwnerTour} className="btn-secondary btn-sm" title="Replay the dashboard guide">
                  <HelpCircle size={14} strokeWidth={3} /> Guide
                </button>
                <button onClick={logout} className="icon-btn border-paper/40 bg-paper/10 text-paper hover:bg-paper/20" aria-label="Logout" title="Logout">
                  <LogOut size={16} />
                </button>
              </div>
            </div>

            {/* desktop tabs */}
            <nav className="mt-4 hidden gap-2 lg:flex">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    cn(
                      "inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 px-4 py-2 text-[13px] font-extrabold uppercase tracking-wider transition-all",
                      isActive ? "border-ink bg-lime text-ink shadow-hardsm" : "border-paper/30 bg-paper/10 text-paper hover:bg-paper/20"
                    )
                  }
                >
                  <n.icon size={15} strokeWidth={2.5} /> {n.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </header>

        {paused && (
          <div className="border-b-2 border-ink bg-[#FFD84D]">
            <div className="container-bk flex items-center gap-2 py-2.5 text-[13px] font-bold">
              ⚠️ Your salon is paused — customers can't book right now. Contact BookKar on WhatsApp to resume.
            </div>
          </div>
        )}

        <main className="container-bk py-6 lg:py-8">
          {/* payment wall — soft: checkout card on every screen until BookKar verifies payment */}
          {!salon.is_paid && (
            <div className="mb-6">
              <PaymentWall />
            </div>
          )}
          <Outlet context={{ reload }} />
        </main>

        {/* mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-white pb-[max(6px,env(safe-area-inset-bottom))] pt-1 lg:hidden">
          <div className="grid grid-cols-4">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-extrabold uppercase tracking-wider",
                    isActive ? "text-brand" : "text-ink/60"
                  )
                }
              >
                <n.icon size={20} strokeWidth={2.5} />
                {n.label}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* self-guided dashboard tutorial (first login + Guide button replay) */}
        <OwnerTour />
      </div>
    </OwnerCtx.Provider>
  );
}

// small helper used by pages to show the "share my link" card
export function ShareLinkCard() {
  const { salon } = useOwner();
  const { toast } = useToast();
  return (
    <Card className="flex items-center justify-between gap-3 bg-softpink p-4">
      <div className="min-w-0">
        <Tape className="tape-top" rot={-2} />
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/65">My booking link</p>
        <p className="num truncate text-[14px] font-bold">bookkar.pk/s/{salon.slug}</p>
      </div>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(`${window.location.origin}/s/${salon.slug}`);
            toast("Link copied ✓");
          } catch {
            toast("Could not copy", "error");
          }
        }}
        className="btn-secondary btn-sm shrink-0"
      >
        <Share2 size={14} strokeWidth={3} /> Copy
      </button>
    </Card>
  );
}

export { todayK };
