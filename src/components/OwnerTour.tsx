import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { Tape } from "@/components/bits";
import { bookKarWaLink } from "@/components/chrome";
import { cn } from "@/lib/utils";

// Self-guided tour for salon owners. Walks the whole interface (Today →
// Bookings → Services → Settings), navigating between tabs automatically.
// Auto-starts ONLY on the owner's first login on this device; replayable any
// time via the Guide button (event "bookkar:owner-tour"). Clear the flag
// (localStorage bk_owner_tour_done) to see it again automatically.

const FLAG = "bk_owner_tour_done";
const EVENT = "bookkar:owner-tour";

interface TourStep {
  route: string;
  target: string | null; // data-tour attribute; null = centered card
  title: string;
  body: string;
  support?: boolean; // final step: show WhatsApp support CTA
}

const STEPS: TourStep[] = [
  {
    route: "/owner",
    target: "tour-header",
    title: "Your dashboard",
    body: "This is your salon's control room. Your salon name and Active/Paused status live up here — Share My Link copies your booking link, View My Page opens what customers see.",
  },
  {
    route: "/owner",
    target: "tour-stats",
    title: "Today's numbers",
    body: "Today's bookings, this week's count and how many are still pending — always up to date, no refresh needed.",
  },
  {
    route: "/owner",
    target: "tour-timeline",
    title: "The Today timeline",
    body: "Every booking for today, sorted by time. Confirm on a pending booking opens WhatsApp with the customer's details — one tap and it's confirmed. Cancel and Mark done are on the same card.",
  },
  {
    route: "/owner/bookings",
    target: "tour-filters",
    title: "All bookings & search",
    body: "Your full history, not just today. Search by name, phone or service, filter by status or date — purani bookings bhi yahan mil jayen gi.",
  },
  {
    route: "/owner/services",
    target: "tour-services",
    title: "Services & prices",
    body: "Tap any price, type the new rate, save — it goes live on your customer page in 30 seconds. Add Service se nayi service ya category add karein.",
  },
  {
    route: "/owner/settings",
    target: "tour-settings",
    title: "Settings",
    body: "Salon name, area, your WhatsApp number and working hours — customers can only book inside the hours you set here.",
  },
  {
    route: "/owner/settings",
    target: "tour-billing",
    title: "Billing & pause",
    body: "7,000 PKR/mo — pay via JazzCash, Easypaisa or Bank and send the screenshot on WhatsApp. If payment is pending, booking pauses automatically; it resumes the moment you're marked paid.",
  },
  {
    route: "/owner",
    target: null,
    title: "You're ready! 🎉",
    body: "Bas itna hi. Confuse ho to top-right Guide button se yeh tour dobara chala sakté hain — ya WhatsApp par message karein, we're a message away.",
    support: true,
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const TW = 340; // tooltip max width
const TH = 250; // tooltip height estimate for placement

export default function OwnerTour() {
  const nav = useNavigate();
  const [idx, setIdx] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const idxRef = useRef<number | null>(null);
  const rafRef = useRef(0);

  idxRef.current = idx;

  const measure = useCallback(() => {
    const i = idxRef.current;
    if (i == null) return;
    const step = STEPS[i];
    const el = step.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, []);

  const finish = useCallback(() => {
    setIdx(null);
    setRect(null);
    try {
      localStorage.setItem(FLAG, new Date().toISOString());
    } catch {
      /* private mode — tour just replays next login */
    }
  }, []);

  const go = useCallback((i: number) => {
    setIdx(i);
    idxRef.current = i;
    setRect(null);
  }, []);

  // auto-start ONLY on the owner's first login on this device. The flag is
  // written the moment the tour opens, so abandoning it early (refresh,
  // Escape, Skip) never triggers it again on later logins. The Guide button
  // replays it on demand.
  useEffect(() => {
    let seen = false;
    try {
      seen = !!localStorage.getItem(FLAG);
    } catch {
      seen = false;
    }
    const t = seen
      ? 0
      : window.setTimeout(() => {
          try {
            localStorage.setItem(FLAG, new Date().toISOString());
          } catch {
            /* private mode — nothing persisted, tour retries next login */
          }
          go(0);
        }, 700);
    const onEvent = () => go(0);
    window.addEventListener(EVENT, onEvent);
    return () => {
      if (t) window.clearTimeout(t);
      window.removeEventListener(EVENT, onEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // navigate + measure whenever the step changes
  useEffect(() => {
    if (idx == null) return;
    const step = STEPS[idx];
    if (window.location.pathname !== step.route) nav(step.route);
    const focus = () => {
      const el = step.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    focus(); // same-page targets exist immediately
    // re-focus + measure a few times — cross-page targets mount after navigation
    const ts = [100, 350, 800].map((ms) =>
      window.setTimeout(() => {
        focus();
        measure();
      }, ms)
    );
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [idx, nav, measure]);

  // keep the spotlight glued to its target while scrolling / resizing
  useEffect(() => {
    if (idx == null) return;
    const onMove = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [idx, measure]);

  // Escape closes the tour
  useEffect(() => {
    if (idx == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, finish]);

  if (idx == null) return null;

  const step = STEPS[idx];
  const first = idx === 0;
  const last = idx === STEPS.length - 1;

  // tooltip placement: prefer below the target, flip above when cramped
  let top: number;
  if (rect) {
    const below = rect.top + rect.height + 14;
    top = below + TH > window.innerHeight - 12 ? Math.max(12, rect.top - TH - 14) : below;
  } else {
    top = Math.max(12, (window.innerHeight - TH) / 2);
  }
  const left = rect
    ? Math.min(Math.max(rect.left + rect.width / 2 - TW / 2, 12), Math.max(12, window.innerWidth - TW - 12))
    : Math.max(12, (window.innerWidth - TW) / 2);

  return (
    <div role="dialog" aria-label="Dashboard guide">
      {/* spotlight hole — solid scrim via giant box-shadow, no blur */}
      {rect && (
        <div
          className="pointer-events-none fixed z-[90] rounded-2xl border-[3px] border-lime transition-[top,left,width,height] duration-300 ease-out"
          style={{
            top: rect.top - 8,
            left: rect.left - 8,
            width: rect.width + 16,
            height: rect.height + 16,
            boxShadow: "0 0 0 9999px rgba(17, 17, 17, 0.72)",
          }}
        />
      )}
      {/* full-screen fallback scrim when there is no target */}
      {!rect && <div className="pointer-events-none fixed inset-0 z-[90] bg-[rgba(17,17,17,0.72)]" />}

      {/* tooltip card */}
      <div
        className="fixed z-[95] w-[min(92vw,340px)] rounded-2xl border-2 border-ink bg-paper shadow-hard transition-[top,left] duration-300 ease-out"
        style={{ top, left, transform: "rotate(-0.6deg)" }}
      >
        <Tape tone="tape-lime" className="-top-3 left-1/2 -translate-x-1/2" rot={-2} />
        <div className="p-5 pt-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/60">
              Step {idx + 1} / {STEPS.length}
            </p>
            <div className="flex gap-1.5">
              {STEPS.map((_, i) => (
                <span key={i} className={cn("h-1.5 w-1.5 rounded-full border border-ink", i <= idx ? "bg-ink" : "bg-transparent")} />
              ))}
            </div>
          </div>
          <h3 className="mt-2 font-display text-xl uppercase leading-tight">{step.title}</h3>
          <p className="mt-2 text-[13.5px] font-medium leading-relaxed text-ink/75">{step.body}</p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <button onClick={finish} className="btn-ghost btn-sm">
              Skip tour
            </button>
            <div className="flex gap-2">
              {!first && (
                <button onClick={() => go(idx - 1)} className="btn-secondary btn-sm">
                  Back
                </button>
              )}
              {step.support ? (
                <a
                  href={bookKarWaLink("Hi BookKar! I just finished the dashboard guide and have a question.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wa btn-sm"
                >
                  <MessageCircle size={14} strokeWidth={3} /> WhatsApp us
                </a>
              ) : null}
              <button onClick={() => (last ? finish() : go(idx + 1))} className={cn("btn-sm", last ? "btn-lime" : "btn-primary")}>
                {last ? "Finish ✓" : "Next"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// fires the tour from anywhere (Guide button in the owner header)
export function startOwnerTour() {
  window.dispatchEvent(new CustomEvent(EVENT));
}
