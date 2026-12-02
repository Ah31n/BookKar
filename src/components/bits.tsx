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
export function Tape({ className, tone = "", rot = -2 }: { className?: string; tone?: string; rot?: number }) {
  return <div aria-hidden className={cn("tape", tone, className)} style={{ transform: `rotate(${rot}deg)` }} />;
}

// ---------- Sticker badge (slightly rotated) ----------
export function Sticker({ children, tone = "bg-lime", rot = -2, className }: { children: ReactNode; tone?: string; rot?: number; className?: string }) {
  return (
    <span
      className={cn("pill", tone, className)}
      style={{ transform: `rotate(${rot}deg)` }}
    >
      {children}
    </span>
  );
}

// ---------- Status pill ----------
const STATUS_STYLE: Record<BookingStatus, { cls: string; label: string }> = {
  pending: { cls: "bg-[#FFD84D] text-ink", label: "Pending" },
  confirmed: { cls: "bg-lime text-ink", label: "Confirmed" },
  done: { cls: "bg-ink/15 text-ink", label: "Done" },
  cancelled: { cls: "bg-[#FF8A80] text-ink", label: "Cancelled" },
};

export function StatusPill({ status, className }: { status: BookingStatus; className?: string }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={cn("pill", s.cls, className)} style={{ transform: "rotate(-1deg)" }}>
      {s.label}
    </span>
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
