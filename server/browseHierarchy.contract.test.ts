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

  it("halts safely on a malformed parent cycle instead of manufacturing a root or duplicate breadcrumb", () => {
    const hierarchy = buildBrowseHierarchy([
      ...categories,
      {
        id: 6, slug: "cycle-a", parentSlug: "cycle-b", jurisdiction: "KE", label: "Cycle A", description: null,
        icon: "compass", colorToken: "blue", sortOrder: 1, isPinned: false, isActive: true,
        exampleQuery: null, journeyDomain: null,
      },
      {
        id: 7, slug: "cycle-b", parentSlug: "cycle-a", jurisdiction: "KE", label: "Cycle B", description: null,
        icon: "compass", colorToken: "blue", sortOrder: 2, isPinned: false, isActive: true,
        exampleQuery: null, journeyDomain: null,
      },
    ]);

    expect(getBrowseAncestors(hierarchy, "cycle-a").map((node) => node.slug)).toEqual(["cycle-b"]);
    expect(hierarchy.roots.map((node) => node.slug)).not.toContain("cycle-a");
    expect(hierarchy.roots.map((node) => node.slug)).not.toContain("cycle-b");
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

  it("does not infer an external, directory, journey, or knowledge destination from metadata that is not an approved mapping", () => {
    expect(resolveBrowseDestination({
      ...categories[0],
      slug: "family-and-child-services",
      journeyDomain: "family",
      navigationMetadata: { directoryId: 33, journeyTemplateId: 12, externalUrl: "https://example.invalid" },
    })).toEqual({
      kind: "hierarchy",
      href: "/browse/family-and-child-services",
      label: "Explore this category",
    });
  });

  it("treats a whitespace-only query as absent and safely encodes a verified query when one exists", () => {
    expect(resolveBrowseDestination({ ...categories[2], exampleQuery: "   " })).toEqual({
      kind: "hierarchy",
      href: "/browse/bail",
      label: "Explore this category",
    });
    expect(resolveBrowseDestination({ ...categories[2], exampleQuery: "Rights & bail / urgent" })).toMatchObject({
      kind: "guidance",
      href: "/navigate?q=Rights%20%26%20bail%20%2F%20urgent",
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
    expect(routerSource).toContain("empty or partial taxonomy snapshot");
    expect(routerSource).toContain("No managed published taxonomy root");
    expect(drawerSource).toContain("trpc.taxonomy.hierarchy.useQuery");
    expect(drawerSource).toContain("limited built-in navigation data");
    expect(drawerSource).toContain("navigate(`/browse/${encodeURIComponent(cat.slug)}`)");
    expect(drawerSource).toContain('role="button"');
    expect(drawerSource).toContain('event.key === "Enter" || event.key === " "');
    expect(appSource).toContain('path="/browse/:slug"');
    expect(appSource).toContain('path="/browse"');
    expect(breadcrumbsSource).toContain('"/browse"');
  });

  it("keeps the hierarchy page keyboard and mobile safeguards in the rendered Browse surface", () => {
    const explorerSource = readFileSync(resolve(process.cwd(), "client/src/pages/BrowseExplorer.tsx"), "utf8");

    // Superseded by the Life Services human-interface redesign: the
    // breadcrumb's aria-label, the children grid's responsive classes, and
    // the not-found/fallback copy all changed wording, but the same five
    // real guarantees this test protects (accessible trail labeling, focus
    // rings, a responsive grid, a real not-found state, a real fallback-mode
    // disclosure) are still present under their new strings.
    expect(explorerSource).toContain('aria-label="Life Services navigation trail"');
    expect(explorerSource).toContain("focus-visible:ring-2");
    expect(explorerSource).toContain("sm:grid-cols-3 lg:grid-cols-4");
    expect(explorerSource).toContain("This isn't available right now");
    expect(explorerSource).toContain("limited built-in data");
  });
});
