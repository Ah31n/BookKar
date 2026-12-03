import { Link, NavLink } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { Logo } from "./bits";
import { waLink } from "@/lib/format";

// BookKar's own WhatsApp CTAs. Number intentionally unset for now: wa.me with no
// phone opens WhatsApp with the message pre-filled and the sender picks the chat.
// To pin a number later, set BOOKKAR_WA (international digits, e.g. "923001234567").
export const BOOKKAR_WA = "";
export const bookKarWaLink = (text: string) =>
  BOOKKAR_WA ? waLink(BOOKKAR_WA, text) : `https://wa.me/?text=${encodeURIComponent(text)}`;

export function PublicNav() {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper">
      <div className="container-bk flex h-16 items-center justify-between gap-3">
        <Link to="/" aria-label="BookKar home" className="flex items-center">
          <Logo />
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3">
          <NavLink
            to="/salons"
            className={({ isActive }) =>
              `rounded-xl px-3 py-2 text-[13px] font-extrabold uppercase tracking-wider transition-colors hover:bg-ink/5 ${isActive ? "text-brand" : "text-ink"}`
            }
          >
            Find Salons
          </NavLink>
          <Link
            to="/login"
            className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-ink bg-white px-4 py-2 text-[13px] font-extrabold uppercase tracking-wider shadow-hardsm transition-all hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            Salon Login
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="halftone-paper border-t-2 border-ink bg-deepgreen text-paper">
      <div className="container-bk py-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <Logo light size="text-3xl" />
            <p className="mt-3 max-w-sm text-[15px] font-medium text-paper/80">
              Book in 30 seconds. No app. No calls. No missed customers.
            </p>
            <p className="mt-2 text-[13px] text-paper/60">
              Made in Lahore ·{" "}
              <span dir="rtl" lang="ur" className="urdu inline-block align-middle text-[14px] text-white">
                لاہور، پاکستان
              </span>
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <a
              href={bookKarWaLink("Hi BookKar! I want BookKar for my salon.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-wa"
            >
              <MessageCircle size={18} strokeWidth={2.5} /> WhatsApp Us
            </a>
            <div className="flex gap-4 text-[13px] font-bold uppercase tracking-wider text-paper/70">
              <Link to="/salons" className="hover:text-lime">
                Find Salons
              </Link>
              <Link to="/login" className="hover:text-lime">
                Salon Login
              </Link>
              <a href="#pricing" className="hover:text-lime">
                Pricing
              </a>
            </div>
          </div>
        </div>
        <div className="mt-10 border-t border-paper/20 pt-5 text-[12px] text-paper/50">
          © {new Date().getFullYear()} BookKar · Lahore, Pakistan · 7,000 PKR/mo · Month to month, no contract
        </div>
      </div>
    </footer>
  );
}
