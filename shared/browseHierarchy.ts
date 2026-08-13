export type BrowseRuntimeSource = "managed" | "fallback";

export type BrowseCategory = {
  id: number;
  slug: string;
  parentSlug: string | null;
  jurisdiction: string;
  label: string;
  description: string | null;
  icon: string;
  colorToken: string;
  sortOrder: number;
  isPinned: boolean;
  isActive: boolean;
  exampleQuery: string | null;
  journeyDomain: string | null;
  synonyms?: string[] | null;
  aliases?: string[] | null;
  searchKeywords?: string[] | null;
  navigationMetadata?: unknown;
};

export type BrowseHierarchy = {
  roots: BrowseCategory[];
  childrenByParent: Record<string, BrowseCategory[]>;
  nodesBySlug: Record<string, BrowseCategory>;
};

function byPublishedOrder(a: BrowseCategory, b: BrowseCategory) {
  return a.sortOrder - b.sortOrder || a.label.localeCompare(b.label);
}

/**
 * Builds one ordered navigation model from the published taxonomy rows.
 * It never repairs, invents, or reassigns relationships: rows under missing
 * parents remain outside the rendered root tree for governance review.
 */
export function buildBrowseHierarchy(categories: BrowseCategory[]): BrowseHierarchy {
  const nodesBySlug: Record<string, BrowseCategory> = {};
  const childrenByParent: Record<string, BrowseCategory[]> = {};

  for (const category of categories) {
    nodesBySlug[category.slug] = category;
    if (category.parentSlug) {
      (childrenByParent[category.parentSlug] ??= []).push(category);
    }
  }

  for (const children of Object.values(childrenByParent)) {
    children.sort(byPublishedOrder);
  }

  const roots = categories
    .filter((category) => category.parentSlug === null)
    .sort(byPublishedOrder);

  return { roots, childrenByParent, nodesBySlug };
}

export function getBrowseAncestors(hierarchy: BrowseHierarchy, slug: string): BrowseCategory[] {
  const node = hierarchy.nodesBySlug[slug];
  if (!node) return [];

  const ancestors: BrowseCategory[] = [];
  const seen = new Set<string>([node.slug]);
  let parentSlug = node.parentSlug;

  while (parentSlug) {
    const parent = hierarchy.nodesBySlug[parentSlug];
    if (!parent || seen.has(parent.slug)) break;
    ancestors.unshift(parent);
    seen.add(parent.slug);
    parentSlug = parent.parentSlug;
  }

  return ancestors;
}
