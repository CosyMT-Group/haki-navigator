import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildBrowseHierarchy, getBrowseAncestors, type BrowseCategory } from "../shared/browseHierarchy";
import { resolveBrowseDestination } from "../shared/browseDestination";

const categories: BrowseCategory[] = [
  {
    id: 1, slug: "legal", parentSlug: null, jurisdiction: "KE", label: "Legal", description: null,
    icon: "scale", colorToken: "purple", sortOrder: 20, isPinned: false, isActive: true,
    exampleQuery: null, journeyDomain: null,
  },
  {
    id: 2, slug: "justice", parentSlug: "legal", jurisdiction: "KE", label: "Justice", description: null,
    icon: "gavel", colorToken: "purple", sortOrder: 10, isPinned: false, isActive: true,
    exampleQuery: null, journeyDomain: null,
  },
  {
    id: 3, slug: "bail", parentSlug: "justice", jurisdiction: "KE", label: "Bail", description: null,
    icon: "gavel", colorToken: "purple", sortOrder: 10, isPinned: false, isActive: true,
    exampleQuery: "Bail guidance", journeyDomain: "legal",
  },
  {
    id: 4, slug: "orphan", parentSlug: "retired-parent", jurisdiction: "KE", label: "Orphan", description: null,
    icon: "compass", colorToken: "blue", sortOrder: 1, isPinned: false, isActive: true,
    exampleQuery: null, journeyDomain: null,
  },
  {
    id: 5, slug: "services", parentSlug: null, jurisdiction: "KE", label: "Services", description: null,
    icon: "map-pin", colorToken: "sky", sortOrder: 10, isPinned: false, isActive: true,
    exampleQuery: null, journeyDomain: null,
  },
];

describe("managed-first Browse hierarchy contract", () => {
  it("orders published roots and children while retaining, rather than repairing, an unlinked node", () => {
    const hierarchy = buildBrowseHierarchy(categories);

    expect(hierarchy.roots.map((node) => node.slug)).toEqual(["services", "legal"]);
    expect(hierarchy.childrenByParent.legal.map((node) => node.slug)).toEqual(["justice"]);
    expect(hierarchy.nodesBySlug.orphan.parentSlug).toBe("retired-parent");
    expect(hierarchy.roots.some((node) => node.slug === "orphan")).toBe(false);
  });

  it("derives a stable ancestor chain from existing parent links only", () => {
    const hierarchy = buildBrowseHierarchy(categories);

    expect(getBrowseAncestors(hierarchy, "bail").map((node) => node.slug)).toEqual(["legal", "justice"]);
    expect(getBrowseAncestors(hierarchy, "orphan")).toEqual([]);
  });

  it("publishes query guidance only when the category itself supplies an existing query", () => {
    expect(resolveBrowseDestination(categories[2])).toEqual({
      kind: "guidance",
      href: "/navigate?q=Bail%20guidance",
      label: "Start guidance for this area",
    });
    expect(resolveBrowseDestination(categories[0])).toEqual({
      kind: "hierarchy",
      href: "/browse/legal",
      label: "Explore this category",
    });
  });

  it("uses the explicit managed-first hierarchy endpoint and exposes fallback mode to the drawer", () => {
    const routerSource = readFileSync(resolve(process.cwd(), "server/routers/taxonomy.ts"), "utf8");
    const drawerSource = readFileSync(resolve(process.cwd(), "client/src/components/TaxonomyNav.tsx"), "utf8");
    const appSource = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
    const breadcrumbsSource = readFileSync(resolve(process.cwd(), "shared/navigationUtility.ts"), "utf8");

    expect(routerSource).toContain("hierarchy: publicProcedure");
    expect(routerSource).toContain('source: "managed"');
    expect(routerSource).toContain('source: "fallback"');
    expect(drawerSource).toContain("trpc.taxonomy.hierarchy.useQuery");
    expect(drawerSource).toContain("limited built-in navigation data");
    expect(drawerSource).toContain("navigate(`/browse/${encodeURIComponent(cat.slug)}`)");
    expect(drawerSource).toContain('role="button"');
    expect(drawerSource).toContain('event.key === "Enter" || event.key === " "');
    expect(appSource).toContain('path="/browse/:slug"');
    expect(appSource).toContain('path="/browse"');
    expect(breadcrumbsSource).toContain('"/browse"');
  });
});
