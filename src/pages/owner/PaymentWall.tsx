import { useState } from "react";
import { BadgeCheck, Copy, MessageCircle, Wallet, Landmark, Check } from "lucide-react";
import { Card } from "@/components/ui/core";
import { Tape } from "@/components/bits";
import { useToast } from "@/components/Toast";
import { BOOKKAR_WA } from "@/components/chrome";
import { phoneDisplay } from "@/lib/format";
import { pkr } from "@/lib/format";
import { useOwner } from "./OwnerLayout";
import { cn } from "@/lib/utils";

// Payment wall (soft): shown on every owner screen while the salon is unpaid.
// Like online checkout — pick a method, send 7,000 PKR to BookKar's number,
// report it on WhatsApp; bookings unlock when BookKar verifies (Mark Paid).

const METHODS = [
  { id: "jazzcash", name: "JazzCash", tag: "Mobile wallet", icon: Wallet },
  { id: "easypaisa", name: "Easypaisa", tag: "Mobile wallet", icon: Wallet },
  { id: "sadapay", name: "SadaPay", tag: "Mobile wallet", icon: Wallet },
  { id: "nayapay", name: "NayaPay", tag: "Mobile wallet", icon: Wallet },
  { id: "raast", name: "Raast", tag: "Any bank app", icon: Landmark },
] as const;

type MethodId = (typeof METHODS)[number]["id"];

const HOW: Record<MethodId, string> = {
  jazzcash: "Open the JazzCash app → Send Money → enter the number below → 7,000 PKR.",
  easypaisa: "Open the Easypaisa app → Send Money → enter the number below → 7,000 PKR.",
  sadapay: "Open SadaPay → Send → to wallet / phone number below → 7,000 PKR.",
  nayapay: "Open NayaPay → Send Money → to the number below → 7,000 PKR.",
  raast: "Open any bank app → Raast / Send Money → to the number below → 7,000 PKR.",
};

// display "0325-6179931" straight from the pinned CTA number
const PAY_NUMBER_DISPLAY = phoneDisplay("0" + BOOKKAR_WA.slice(2));

export default function PaymentWall() {
  const { salon } = useOwner();
  const { toast } = useToast();
  const [method, setMethod] = useState<MethodId | null>(null);
  const [reported, setReported] = useState(false);

  const waReport = () => {
    const chosen = METHODS.find((m) => m.id === method)?.name ?? "wallet";
    const text = `Hi BookKar! ${salon.name} has paid ${pkr(7000)} via ${chosen} to ${PAY_NUMBER_DISPLAY}. Screenshot attached here — please verify and unlock bookings.`;
    return `https://wa.me/${BOOKKAR_WA}?text=${encodeURIComponent(text)}`;
  };

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(PAY_NUMBER_DISPLAY);
      toast("Number copied ✓");
    } catch {
      toast("Could not copy", "error");
    }
  };

  // after reporting: slim "awaiting verification" strip
  if (reported) {
    return (
      <Card className="border-ink bg-[#FFD84D] p-4">
        <Tape tone="tape-lime" className="-top-3 right-8" rot={3} />
        <div className="flex flex-wrap items-center gap-3">
          <BadgeCheck size={22} strokeWidth={2.5} className="shrink-0 text-ink" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold">Payment reported — BookKar is verifying on WhatsApp.</p>
            <p className="text-[12px] font-semibold text-ink/70">
              Bookings stay paused until verified. Galat method report kiya?{" "}
              <button onClick={() => setReported(false)} className="underline">
                Change method
              </button>
            </p>
          </div>
          <a href={waReport()} target="_blank" rel="noopener noreferrer" className="btn-wa btn-sm shrink-0">
            <MessageCircle size={14} strokeWidth={3} /> Open chat again
          </a>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-ink bg-softpink p-5 shadow-hard">
      <Tape tone="tape-lime" className="-top-3 left-8" rot={-3} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/60">Subscription payment</p>
          <p className="mt-1 font-display text-xl uppercase leading-tight sm:text-2xl">Unlock bookings — {pkr(7000)}/mo</p>
        </div>
        <div className="rounded-xl border-2 border-ink bg-white px-3 py-2 text-right shadow-hardsm">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-ink/60">Amount</p>
          <p className="num font-display text-xl leading-tight">{pkr(7000)}</p>
        </div>
      </div>

      <p className="mt-2 text-[13px] font-semibold text-ink/75">
        Aapka salon paused hai — customers book nahi kar sakté. Payment bhejein, BookKar verify karega, bookings khul jayen gi.
      </p>

      {/* method tiles */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {METHODS.map((m, i) => (
          <button
            key={m.id}
            onClick={() => setMethod(m.id)}
            className={cn(
              "flex flex-col items-start gap-1 rounded-xl border-2 border-ink px-3 py-2.5 text-left transition-all",
              ["tilt-a", "tilt-b", "tilt-c", "tilt-d", "tilt-e"][i],
              method === m.id ? "bg-lime shadow-hardsm" : "bg-white hover:-translate-y-0.5 hover:shadow-hardsm"
            )}
          >
            <m.icon size={16} strokeWidth={2.5} className="text-ink" />
            <span className="text-[13px] font-extrabold leading-none">{m.name}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-ink/55">{m.tag}</span>
          </button>
        ))}
      </div>

      {/* selected-method checkout steps */}
      {method && (
        <div className="mt-4 rounded-xl border-2 border-ink bg-white p-4">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/60">
            How to pay — {METHODS.find((m) => m.id === method)?.name}
          </p>
          <ol className="mt-2 space-y-1.5 text-[13.5px] font-semibold text-ink/80">
            <li className="flex gap-2">
              <span className="font-display">1.</span> {HOW[method]}
            </li>
            <li className="flex gap-2">
              <span className="font-display">2.</span>
              <span className="min-w-0">
                Number:{" "}
                <span className="num inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-softpink px-2 py-0.5 font-display text-[15px]">
                  {PAY_NUMBER_DISPLAY}
                  <button onClick={copyNumber} className="p-0.5" aria-label="Copy number" title="Copy number">
                    <Copy size={13} strokeWidth={2.5} />
                  </button>
                </span>
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-display">3.</span> Reference mein apna salon ka naam likhein — e.g. “{salon.name}”.
            </li>
          </ol>
          <a href={waReport()} target="_blank" rel="noopener noreferrer" className="btn-wa mt-4 w-full">
            <MessageCircle size={15} strokeWidth={3} /> I’ve sent it ✓ — send screenshot on WhatsApp
          </a>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-ink/55">
            <Check size={12} strokeWidth={3} /> Verified on WhatsApp — bookings unlock right after
          </p>
        </div>
      )}
    </Card>
  );
}
