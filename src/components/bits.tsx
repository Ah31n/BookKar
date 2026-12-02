import { useEffect, useMemo, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, Phone, MessageCircle } from "lucide-react";
import type { BookingStatus } from "@/lib/data";
import { cn } from "@/lib/utils";

// ---------- Logo ----------
export function Logo({ light = false, size = "text-xl" }: { light?: boolean; size?: string }) {
  return (
    <span className={cn("font-display uppercase tracking-wide", size, light ? "text-paper" : "text-ink")}>
      B00K
      <span className="mx-1 inline-block h-2.5 w-2.5 rounded-full border-2 border-ink bg-brand" aria-hidden />
      KAR
    </span>
  );
}

// ---------- Tape strip ----------
export function Tape({ className, tone = "", rot = -1.5 }: { className?: string; tone?: string; rot?: number }) {
  return <div aria-hidden className={cn("tape", tone, className)} style={{ transform: `rotate(${rot}deg)` }} />;
}

// ---------- Sticker badge (die-cut: white outline + ink border, slightly rotated) ----------
export function Sticker({ children, tone = "bg-lime", rot = -3, className }: { children: ReactNode; tone?: string; rot?: number; className?: string }) {
  return (
    <span
      className={cn("pill sticker-cut", tone, className)}
      style={{ transform: `rotate(${rot}deg)` }}
    >
      {children}
    </span>
  );
}

// ---------- Hand-drawn SVG underline (Illustrator rough stroke → web) ----------
// A wobbly double marker stroke, drawn with cubic curves — NEVER a rect bar.
// Renders below the word in normal flow: 4px gap, no overlap with the text.
export function SketchUnderline({ className, stroke = "#FF5400" }: { className?: string; stroke?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 220 16"
      preserveAspectRatio="none"
      className={cn("block h-[12px] w-full", className)}
      fill="none"
    >
      <path
        d="M4 11 C 36 5, 74 13, 112 9 C 150 5, 186 12, 216 8"
        stroke={stroke}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M10 13.5 C 48 9.5, 90 14.5, 132 11 C 168 8.5, 196 13.5, 212 11.5"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.75"
      />
    </svg>
  );
}

// ---------- Marker swipe highlight (Procreate → web) ----------
// Thick lime stroke sitting BEHIND one word, overshooting its edges.
export function MarkerSwipe({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("relative inline-block", className)}>
      <svg
        aria-hidden
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        className="absolute -inset-x-[6%] inset-y-[-2px] h-[calc(100%+4px)] w-[calc(100%+12%)]"
        fill="none"
      >
        <path
          d="M4 17 C 18 11, 34 13.5, 52 12 C 70 10.5, 86 12.5, 97 11"
          stroke="#D9FF3D"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M7 20 C 30 16, 55 18, 94 15.5"
          stroke="#D9FF3D"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.85"
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

// ---------- Status sticker ----------
// Pending = lime · Confirmed = deep green/white · Done = grey · Cancelled = red, struck through
const STATUS_STYLE: Record<BookingStatus, { cls: string; label: string }> = {
  pending: { cls: "bg-lime text-ink", label: "Pending" },
  confirmed: { cls: "bg-deepgreen text-paper", label: "Confirmed" },
  done: { cls: "bg-ink/15 text-ink", label: "Done" },
  cancelled: { cls: "bg-[#FF8A80] text-ink line-through", label: "Cancelled" },
};

export function StatusPill({ status, className }: { status: BookingStatus; className?: string }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={cn("pill sticker-cut", s.cls, className)} style={{ transform: "rotate(-2deg)" }}>
      {s.label}
    </span>
  );
}

// ---------- "TAKEN" ticket strike (inline SVG — dashed diagonal, not a gradient) ----------
export function TakenStrike() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 44"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <line
        x1="5"
        y1="39"
        x2="95"
        y2="5"
        stroke="rgba(17,17,17,0.45)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="6 5"
      />
    </svg>
  );
}

// ---------- Category badge ----------
const CAT_TONE: Record<string, string> = {
  Hair: "bg-lime text-ink",
  Facial: "bg-softpink text-ink",
  Makeup: "bg-[#E4D4FF] text-ink",
  Nails: "bg-[#CFE8FF] text-ink",
};

export function CategoryBadge({ category, className }: { category: string; className?: string }) {
  return <span className={cn("pill", CAT_TONE[category] || "bg-white text-ink", className)}>{category}</span>;
}

// ---------- Rating badge ----------
export function RatingBadge({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("pill bg-lime text-ink", className)} style={{ transform: "rotate(2deg)" }}>
      <Star size={12} className="fill-ink text-ink" strokeWidth={3} /> {rating.toFixed(1)}
    </span>
  );
}

// ---------- Quick contact buttons ----------
export function CallBtn({ phone, name }: { phone: string; name?: string }) {
  return (
    <a href={`tel:${phone.replace(/\s/g, "")}`} className="icon-btn" aria-label={name ? `Call ${name}` : "Call"} title="Call">
      <Phone size={16} strokeWidth={2.5} />
    </a>
  );
}

export function WaBtn({ href, label = "WhatsApp", className }: { href: string; label?: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("icon-btn bg-wa text-white", className)} aria-label={label} title={label}>
      <MessageCircle size={16} strokeWidth={2.5} />
    </a>
  );
}

// ---------- Empty state ----------
export function EmptyState({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-ink/30 bg-white/60 px-6 py-10 text-center">
      <div className="flex h-16 w-16 rotate-[-3deg] items-center justify-center rounded-2xl border-2 border-ink bg-softpink text-ink shadow-hardsm">
        {icon}
      </div>
      <p className="font-display text-lg uppercase">{title}</p>
      {sub && <p className="max-w-xs text-[13px] text-ink/60">{sub}</p>}
      {action}
    </div>
  );
}

// ---------- Confetti burst of small stickers ----------
const STICKERS = ["✂️", "💅", "💄", "🌸", "⭐", "✨", "🗓️", "🎀"];
const COLORS = ["#FF5400", "#D9FF3D", "#F9E2E1", "#034102", "#FFD84D"];

export function Confetti({ show }: { show: boolean }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        emoji: Math.random() < 0.55 ? STICKERS[Math.floor(Math.random() * STICKERS.length)] : "",
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        x: (Math.random() - 0.5) * 340,
        y: -(Math.random() * 300 + 60),
        rot: (Math.random() - 0.5) * 540,
        delay: Math.random() * 0.15,
        square: Math.random() < 0.45,
      })),
    []
  );
  return (
    <AnimatePresence>
      {show && (
        <div className="pointer-events-none fixed inset-x-0 top-1/2 z-[95]" aria-hidden>
          {pieces.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
              animate={{ x: p.x, y: p.y, opacity: 0, rotate: p.rot, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.15, delay: p.delay, ease: [0.12, 0.8, 0.3, 1] }}
              className="absolute left-1/2 top-0 flex items-center justify-center border-2 border-ink text-2xl"
              style={
                p.square
                  ? { background: p.color, width: 18, height: 18, borderRadius: 4 }
                  : { border: "none", width: 32, height: 32, borderRadius: 8 }
              }
            >
              {p.emoji}
            </motion.span>
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}

// ---------- Page transition wrapper ----------
export function FadeUp({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// stagger container for card lists
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

// ---------- Confetti auto-unmount helper ----------
export function useAutoFalse(on: boolean, off: () => void, ms = 1600) {
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(off, ms);
    return () => clearTimeout(t);
  }, [on, off, ms]);
}
