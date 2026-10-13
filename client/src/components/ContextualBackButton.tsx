/**
 * ContextualBackButton — Phase D: Routing
 *
 * A smart back button that:
 * 1. Uses browser history.back() when there is history to go back to
 * 2. Falls back to a provided `fallbackHref` when navigated directly
 * 3. Renders nothing if neither is available
 *
 * Usage:
 *   <ContextualBackButton fallbackHref="/knowledge" label="Back to Knowledge Base" />
 */
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface ContextualBackButtonProps {
  /** Fallback destination when there is no browser history */
  fallbackHref?: string;
  /** When set, Back always goes here regardless of browser history --
   * for contexts where "back" has one real, specific meaning (e.g. the
   * Organization Intelligence Center's own organization profile) rather
   * than "wherever the browser happened to come from", which could be an
   * unrelated page or another OIC layer. */
  forceHref?: string;
  /** Button label text */
  label?: string;
  /** Additional CSS classes */
  className?: string;
  /** Variant: ghost (default) or outline */
  variant?: "ghost" | "outline";
}

export function ContextualBackButton({
  fallbackHref,
  forceHref,
  label = "Back",
  className,
  variant = "ghost",
}: ContextualBackButtonProps) {
  const [, navigate] = useLocation();
  const [hasHistory, setHasHistory] = useState(false);

  useEffect(() => {
    // history.length > 1 means there's a page to go back to
    // We check > 2 to account for the current page itself
    setHasHistory(window.history.length > 2);
  }, []);

  const handleBack = () => {
    if (forceHref) {
      navigate(forceHref);
    } else if (hasHistory) {
      window.history.back();
    } else if (fallbackHref) {
      navigate(fallbackHref);
    }
  };

  if (!forceHref && !hasHistory && !fallbackHref) return null;

  return (
    <button
      onClick={handleBack}
      className={cn(
        "flex items-center gap-1.5 text-sm font-medium transition-colors min-h-[44px] px-2 -ml-2",
        variant === "ghost"
          ? "text-muted-foreground hover:text-foreground"
          : "border border-border rounded-lg px-3 text-foreground hover:bg-muted",
        className
      )}
      aria-label={label}
    >
      <ArrowLeft className="h-4 w-4 flex-shrink-0" />
      {label}
    </button>
  );
}

export default ContextualBackButton;
