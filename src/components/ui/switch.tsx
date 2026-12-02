import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-ink bg-white transition-colors focus-visible:outline-3 data-[state=checked]:bg-lime",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block h-4 w-4 translate-x-[4px] rounded-full border-2 border-ink bg-ink shadow-sm transition-transform data-[state=checked]:translate-x-[24px] data-[state=checked]:bg-deepgreen" />
    </SwitchPrimitive.Root>
  );
}
