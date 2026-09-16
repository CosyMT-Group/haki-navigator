import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StickyActionBarProps {
  children: ReactNode;
  className?: string;
}

/** Keeps the page's one primary action reachable through a long scroll,
 *  without following the user past the bottom of the page content. */
export function StickyActionBar({ children, className }: StickyActionBarProps) {
  return (
    <div
      className={cn(
        "sticky bottom-0 -mx-4 sm:mx-0 px-4 sm:px-0 py-3 sm:py-0 sm:pt-2",
        "bg-gradient-to-t from-background via-background/95 to-transparent sm:bg-none",
        "flex items-center gap-2",
        className
      )}
    >
      {children}
    </div>
  );
}
