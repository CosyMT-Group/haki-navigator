import { trpc } from "@/lib/trpc";

// Civic domains actually presented to citizens on the Public Participation
// surface -- mirrors HomeCipePanel's SHOWN_DOMAINS exactly, so the count
// quoted here never disagrees with the panel showing the same items below it.
const SHOWN_PARTICIPATION_DOMAINS = new Set(["poll", "survey", "consultation", "petition"]);

/**
 * Single source of truth for the small set of real, live platform numbers
 * the home page quotes in more than one place (the hero status readout and
 * the navigation manifest's per-destination counts). Every query here uses
 * the exact same input shape as the component that "owns" that data
 * elsewhere in the app (HomeNoticePanel, HomeCipePanel, AppLayout's hover
 * prefetch) so React Query serves one shared cache entry instead of
 * duplicating network requests just because two components happen to want
 * the same number.
 *
 * Nothing here is fabricated -- every figure is a real count from a real
 * query. Sections render a loading state rather than a guessed number.
 */
export function useHomeLiveStats() {
  const directoryStats = trpc.businesses.getDirectoryLiveStats.useQuery(undefined, {
    staleTime: 60_000,
  });
  const opportunities = trpc.opportunity.list.useQuery({ limit: 50 }, {
    staleTime: 60_000,
  });
  const notices = trpc.notices.getHomeNotices.useQuery({ includeHistory: true }, {
    staleTime: 60_000,
  });
  const participation = trpc.engagementIndex.discover.useQuery(
    { limit: 24, sort: "recently_opened" },
    { staleTime: 60_000 }
  );
  // Same query key Home.tsx's own domain-chip row uses (taxonomyQuery) --
  // shares one cached request rather than firing a second one just for
  // this count.
  const taxonomy = trpc.taxonomy.list.useQuery(
    { jurisdiction: "KE", parentSlug: null, includeChildren: false },
    { staleTime: 5 * 60 * 1000 }
  );

  const noticesCount = (notices.data ?? []).length;
  const opportunitiesCount = (opportunities.data?.items ?? []).length;
  const participationCount = (participation.data?.items ?? []).filter((item) =>
    SHOWN_PARTICIPATION_DOMAINS.has(item.domainType)
  ).length;
  const lifeServiceDomainsCount = (taxonomy.data ?? []).length;

  return {
    totalOrganizations: directoryStats.data?.totalOrganizations ?? null,
    totalVerified: directoryStats.data?.totalVerified ?? null,
    totalSectors: directoryStats.data?.totalSectors ?? null,
    totalServices: directoryStats.data?.totalServices ?? null,
    noticesCount,
    opportunitiesCount,
    participationCount,
    lifeServiceDomainsCount,
    opportunities: opportunities.data?.items ?? [],
    isLoading: directoryStats.isLoading || opportunities.isLoading || notices.isLoading || participation.isLoading,
    isTaxonomyLoading: taxonomy.isLoading,
    isError: directoryStats.isError,
  };
}
