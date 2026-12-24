import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** An answer-sheet bubble. Decorative: say what it means in text next to it. */
export function Bubble({
  filled = false,
  title,
  children,
}: {
  filled?: boolean;
  title?: string;
  children?: ReactNode;
}) {
  return (
    <span
      aria-hidden
      title={title}
      className={cn(
        "inline-flex size-6.5 shrink-0 items-center justify-center rounded-full border text-[13px] leading-none tabular-nums",
        filled
          ? "border-foreground bg-foreground text-background"
          : "text-sheet",
      )}
    >
      {children}
    </span>
  );
}
