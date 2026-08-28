import { forwardRef, type HTMLAttributes, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface InteractiveRowProps extends HTMLAttributes<HTMLDivElement> {
  onActivate: () => void;
  disabled?: boolean;
}

/**
 * A <div> that behaves like a real interactive control: keyboard-focusable,
 * activates on Enter/Space, and carries role="button" for assistive tech.
 * Extracted from the correct-by-hand pattern already used in Home.tsx and
 * TaxonomyNav.tsx so future clickable rows don't have to re-derive it.
 *
 * Prefer a real <button> or <Link> when the content is simple — reach for
 * this only when the interactive surface needs to be a non-button element
 * (e.g. a card-like row with its own internal layout).
 */
export const InteractiveRow = forwardRef<HTMLDivElement, InteractiveRowProps>(
  ({ onActivate, disabled, className, onKeyDown, children, tabIndex, ...rest }, ref) => {
    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (disabled) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onActivate();
      }
    };

    return (
      <div
        ref={ref}
        role="button"
        tabIndex={disabled ? -1 : (tabIndex ?? 0)}
        aria-disabled={disabled || undefined}
        className={cn(disabled && "pointer-events-none opacity-50", className)}
        onClick={disabled ? undefined : onActivate}
        onKeyDown={handleKeyDown}
        {...rest}
      >
        {children}
      </div>
    );
  }
);
InteractiveRow.displayName = "InteractiveRow";
