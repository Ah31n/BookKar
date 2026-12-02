import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type LabelHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes, type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// ---------- Button ----------
const buttonVariants = cva(
  "inline-flex min-h-[44px] select-none items-center justify-center gap-2 rounded-xl border-2 border-ink px-5 py-2 text-[15px] font-bold uppercase tracking-wide transition-all duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white shadow-hard hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#111111]",
        secondary: "bg-white text-ink shadow-hard hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#111111]",
        dark: "bg-deepgreen text-white shadow-hard hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#111111]",
        lime: "bg-lime text-ink shadow-hard hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#111111]",
        wa: "bg-wa text-white shadow-hard hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#111111]",
        ghost: "bg-transparent text-ink shadow-none active:translate-x-0 active:translate-y-0 active:scale-[0.97]",
      },
      size: {
        default: "",
        sm: "min-h-[40px] px-3 text-[13px]",
        icon: "h-11 w-11 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  }
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => (
  <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";

// ---------- Card ----------
export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { hover?: boolean }>(
  ({ className, hover, ...props }, ref) => (
    <div ref={ref} className={cn("relative rounded-2xl border-2 border-ink bg-white shadow-hard", hover && "transition-all duration-200 hover:-translate-y-1 hover:rotate-[-0.5deg] hover:shadow-hardlg", className)} {...props} />
  )
);
Card.displayName = "Card";

// ---------- Input / Textarea / Select / Label ----------
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn("min-h-[44px] w-full rounded-xl border-2 border-ink bg-white px-3.5 py-2.5 text-[15px] font-medium text-ink placeholder:font-normal placeholder:text-ink/35 transition-shadow focus:border-brand focus:shadow-input focus:outline-none", className)} {...props} />
));
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn("min-h-[80px] w-full rounded-xl border-2 border-ink bg-white px-3.5 py-2.5 text-[15px] font-medium text-ink placeholder:font-normal placeholder:text-ink/35 transition-shadow focus:border-brand focus:shadow-input focus:outline-none", className)} {...props} />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn("min-h-[44px] w-full appearance-none rounded-xl border-2 border-ink bg-white bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23111111%22 stroke-width=%223%22><path d=%22M6 9l6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_12px_center] bg-no-repeat px-3.5 py-2.5 pr-9 text-[15px] font-medium text-ink transition-shadow focus:border-brand focus:shadow-input focus:outline-none", className)} {...props} />
));
Select.displayName = "Select";

export function Label({ className, children, htmlFor, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/70", className)} {...props}>
      {children}
    </label>
  );
}

// ---------- Badge ----------
const badgeVariants = cva("inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider", {
  variants: {
    tone: {
      lime: "bg-lime text-ink",
      brand: "bg-brand text-white",
      pink: "bg-softpink text-ink",
      green: "bg-deepgreen text-white",
      white: "bg-white text-ink",
      yellow: "bg-[#FFD84D] text-ink",
      red: "bg-[#FF8A80] text-ink",
      grey: "bg-ink/10 text-ink",
      hair: "bg-lime text-ink",
      facial: "bg-softpink text-ink",
      makeup: "bg-[#E4D4FF] text-ink",
      nails: "bg-[#CFE8FF] text-ink",
    },
  },
  defaultVariants: { tone: "white" },
});

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}
export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

// ---------- Skeleton ----------
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-ink/10", className)} />;
}
