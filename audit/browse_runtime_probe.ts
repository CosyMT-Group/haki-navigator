import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";

const context: TrpcContext = {
  user: null,
  req: { protocol: "https", headers: {} } as TrpcContext["req"],
  res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
};

const caller = appRouter.createCaller(context);
const categories = await caller.taxonomy.list({ jurisdiction: "KE", includeChildren: true });
const topLevel = categories.filter((category: any) => !category.parentSlug);
const children = categories.filter((category: any) => Boolean(category.parentSlug));
const searchResults = await caller.taxonomy.search({ query: "passport", jurisdiction: "KE" });

console.log(JSON.stringify({
  categoryCount: categories.length,
  topLevelCount: topLevel.length,
  childCount: children.length,
  sampleTopLevel: topLevel.slice(0, 5).map((category: any) => ({ slug: category.slug, label: category.label, exampleQuery: category.exampleQuery })),
  passportSearchCount: searchResults.length,
  passportSearchSample: searchResults.slice(0, 3).map((category: any) => ({ slug: category.slug, label: category.label, exampleQuery: category.exampleQuery })),
  browseSelectionContract: "TaxonomyNav.handleSelect -> /navigate?q=<exampleQuery|label>",
  existingBrowseSurface: "/knowledge",
}, null, 2));
