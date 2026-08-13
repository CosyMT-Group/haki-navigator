import type { BrowseCategory } from "./browseHierarchy";

export type BrowseDestination =
  | { kind: "guidance"; href: string; label: string }
  | { kind: "hierarchy"; href: string; label: string };

/**
 * Returns only destinations already evidenced by the published taxonomy record.
 * A journey domain is not treated as a target because it is not a template ID or
 * an approved route mapping. Directory, profile, knowledge, and service targets
 * remain intentionally unresolved until governed mappings are supplied.
 */
export function resolveBrowseDestination(category: BrowseCategory): BrowseDestination {
  if (category.exampleQuery?.trim()) {
    return {
      kind: "guidance",
      href: `/navigate?q=${encodeURIComponent(category.exampleQuery)}`,
      label: "Start guidance for this area",
    };
  }

  return {
    kind: "hierarchy",
    href: `/browse/${encodeURIComponent(category.slug)}`,
    label: "Explore this category",
  };
}
