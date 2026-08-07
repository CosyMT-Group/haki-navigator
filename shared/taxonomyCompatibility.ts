import { CANONICAL_TAXONOMY_CATEGORIES } from "./taxonomyData";

type CanonicalCategory = {
  slug: string;
  parentSlug: string | null;
};

const categoriesBySlug = new Map(
  (CANONICAL_TAXONOMY_CATEGORIES as CanonicalCategory[]).map((category) => [category.slug, category])
);

/**
 * Legacy CKM workflow labels that predate the canonical Browse taxonomy.
 * The canonical slug remains the public/UI identifier; these aliases are
 * compatibility values used only when filtering existing CKM rows.
 */
const LEGACY_ROOT_ALIASES: Record<string, string[]> = {
  business: ["commercial"],
  health: ["health", "healthcare"],
  land: ["property", "housing"],
  "land-housing": ["property", "housing"],
  "law-rights": ["law_enforcement", "legal"],
  "money-tax": ["taxation", "financial", "finance"],
  "transport-travel": ["transport", "mobility", "immigration"],
  identity: ["identity", "immigration"],
  employment: ["employment", "labour"],
  education: ["education"],
  "family-community": ["family", "community"],
  "agriculture-environment": ["agriculture", "environment"],
  organisations: ["organisations", "public_services"],
  "find-services": ["public_services", "location"],
  emergencies: ["emergency", "safety"],
  "laws-guides": ["legal", "information"],
};

function rootSlugFor(slug: string): string | null {
  const visited = new Set<string>();
  let current = categoriesBySlug.get(slug);
  while (current && current.parentSlug && !visited.has(current.slug)) {
    visited.add(current.slug);
    current = categoriesBySlug.get(current.parentSlug);
  }
  return current?.slug ?? null;
}

/** Return canonical and legacy values that may represent a Browse selection. */
export function getTaxonomyQueryAliases(slug: string): string[] {
  const rootSlug = rootSlugFor(slug);
  const aliases = [slug, rootSlug ?? slug, ...(rootSlug ? LEGACY_ROOT_ALIASES[rootSlug] ?? [] : [])];
  return [...new Set(aliases.filter(Boolean))];
}

/** Match a stored CKM taxonomy value against a canonical Browse selection. */
export function taxonomyValueMatchesBrowseSlug(storedValue: string | null | undefined, browseSlug: string): boolean {
  if (!storedValue) return false;
  return getTaxonomyQueryAliases(browseSlug).includes(storedValue);
}
