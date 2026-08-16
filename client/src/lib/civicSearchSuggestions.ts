export type CivicSearchSuggestion = {
  id: string;
  title: string;
  description: string;
  href: string;
  group: "participation" | "notices";
};

type ParticipationRecord = {
  id?: number | string;
  slug?: string;
  title?: string;
  category?: string | null;
  verifiedIssuerName?: string | null;
};

type NoticeRecord = {
  id?: number | string;
  slug?: string;
  title?: string;
  category?: string | null;
  sourceName?: string | null;
};

/**
 * Converts canonical database records into small, route-ready header search
 * suggestions. It intentionally discards malformed rows instead of inventing
 * fallback civic content.
 */
export function buildCivicSearchSuggestions(
  consultations: ParticipationRecord[] | undefined,
  notices: NoticeRecord[] | undefined
): CivicSearchSuggestion[] {
  const participation = (consultations ?? []).flatMap((item) => {
    if (!item.title || !item.slug) return [];
    return [{
      id: `participation-${item.id ?? item.slug}`,
      title: item.title,
      description: item.verifiedIssuerName || item.category || "Public participation record",
      href: `/cipe/${item.slug}`,
      group: "participation" as const,
    }];
  });
  const publicNotices = (notices ?? []).flatMap((item) => {
    if (!item.title || !item.slug) return [];
    return [{
      id: `notice-${item.id ?? item.slug}`,
      title: item.title,
      description: item.sourceName || item.category || "Public notice",
      href: `/notices/${item.slug}`,
      group: "notices" as const,
    }];
  });

  return [...participation, ...publicNotices];
}

export function filterCivicSearchSuggestions(
  suggestions: CivicSearchSuggestion[],
  query: string,
  limit = 8
): CivicSearchSuggestion[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matching = normalizedQuery
    ? suggestions.filter((suggestion) => `${suggestion.title} ${suggestion.description}`.toLocaleLowerCase().includes(normalizedQuery))
    : suggestions;
  return matching.slice(0, limit);
}
