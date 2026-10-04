import { useEffect, useRef } from "react";
import { useSearch } from "wouter";

/**
 * Cross-layer deep-linking (Command Center Dossier, section D: "every card
 * is a door, not a tile"). The Executive Command Center's attention feed
 * links to other OIC screens with a `?focus=<key>` query param; the
 * destination screen uses this hook to scroll that specific section into
 * view and highlight it, so clicking a flagged bottleneck on the Command
 * Center lands ON that bottleneck elsewhere, not just on the right page.
 *
 * Deliberately URL state, not route state -- so the link is a real,
 * shareable, reloadable URL (`?org=slug&focus=bottlenecks`), consistent
 * with every other OIC navigation already being a real URL (OicShell's own
 * header comment).
 */
export function useOicFocus(): string | null {
  const search = useSearch();
  return new URLSearchParams(search).get("focus");
}

export function useOicFocusTarget(key: string) {
  const focus = useOicFocus();
  const ref = useRef<HTMLDivElement>(null);
  const isFocused = focus === key;
  useEffect(() => {
    if (isFocused && ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // Only ever fire on the focus key changing, not on every re-render of
    // the destination panel (e.g. a query refetch) -- scrolling the user
    // away mid-read on an unrelated data refresh would be hostile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);
  return { ref, isFocused };
}
