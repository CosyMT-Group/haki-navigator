import { useEffect, useState } from "react";

// Shared debounce hook -- previously hand-rolled identically (useState +
// useEffect + setTimeout) in TaxonomyNav.tsx, ResourceHub.tsx,
// BusinessDirectorySearch.tsx and UniversalSearch.tsx (the source of this
// extraction). Consolidated here so future live-search/filter UIs reuse one
// implementation instead of a fifth copy.
export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
