/**
 * Volume I — Chapter 8: Search Experience
 *
 * Canonical search experience contract.
 * Defines search modalities, ranking criteria, corpus coverage,
 * and the deterministic/non-fabricating search boundary.
 *
 * Implementation rule: search results must come from CKM/UDRE corpus only.
 * Ranking must be trust-aware. Empty states must be honest.
 * Voice/image/OCR search must not be simulated without real capability.
 */

// ── Search modality types ─────────────────────────────────────────────────────

export const SEARCH_MODALITIES = [
  "text",
  "voice",
  "image_ocr",
  "barcode_qr",
  "natural_language",
  "semantic",
  "personalised",
  "offline",
] as const;
export type SearchModality = (typeof SEARCH_MODALITIES)[number];

export const SEARCH_CORPUS_TYPES = [
  "workflows",
  "life_events",
  "organisations",
  "laws",
  "articles",
  "categories",
  "locations",
  "documents",
  "notices",
  "partners",
] as const;
export type SearchCorpusType = (typeof SEARCH_CORPUS_TYPES)[number];

export const SEARCH_RANKING_SIGNALS = [
  "text_relevance",
  "trust_score",
  "verification_status",
  "recency",
  "county_relevance",
  "archetype_relevance",
  "popularity",
  "offline_availability",
] as const;
export type SearchRankingSignal = (typeof SEARCH_RANKING_SIGNALS)[number];

export const SEARCH_IMPLEMENTATION_STATUSES = [
  "implemented",
  "partial",
  "planned",
  "missing",
] as const;
export type SearchImplementationStatus =
  (typeof SEARCH_IMPLEMENTATION_STATUSES)[number];

// ── Search capability entries ─────────────────────────────────────────────────

export interface SearchCapabilityEntry {
  id: string;
  modality: SearchModality;
  label: string;
  description: string;
  corpusCoverage: SearchCorpusType[];
  rankingSignals: SearchRankingSignal[];
  implementationStatus: SearchImplementationStatus;
  offlineBehaviour: "full" | "cached_only" | "unavailable";
  existingArtifacts: string[];
  gapNote: string | null;
  privacyNote: string | null;
  constitutionalConstraint: string | null;
}

/**
 * The canonical search experience contract.
 */
export const SEARCH_CAPABILITY_CATALOG: SearchCapabilityEntry[] = [
  {
    id: "universal-text-search",
    modality: "text",
    label: "Universal Text Search",
    description:
      "Cross-entity text search across all CKM corpus types with facet filters and URL state.",
    corpusCoverage: [
      "workflows",
      "life_events",
      "organisations",
      "laws",
      "articles",
      "categories",
    ],
    rankingSignals: ["text_relevance", "verification_status"],
    implementationStatus: "implemented",
    offlineBehaviour: "cached_only",
    existingArtifacts: [
      "UniversalSearch.tsx",
      "server/routers/udre.ts (query procedure)",
    ],
    gapNote: null,
    privacyNote: null,
    constitutionalConstraint:
      "Results must come from CKM/UDRE corpus only — never fabricated.",
  },
  {
    id: "faceted-entity-filter",
    modality: "text",
    label: "Faceted Entity Type Filter",
    description:
      "Filter search results by entity type: Processes, Life Events, Articles, Categories.",
    corpusCoverage: ["workflows", "life_events", "articles", "categories"],
    rankingSignals: ["text_relevance"],
    implementationStatus: "implemented",
    offlineBehaviour: "cached_only",
    existingArtifacts: ["UniversalSearch.tsx (URL state + facets)"],
    gapNote: null,
    privacyNote: null,
    constitutionalConstraint: null,
  },
  {
    id: "trust-aware-ranking",
    modality: "text",
    label: "Trust-Aware Result Ranking",
    description:
      "Rank search results by trust score and verification status, surfacing verified content first.",
    corpusCoverage: ["workflows", "organisations", "laws", "notices"],
    rankingSignals: ["trust_score", "verification_status", "text_relevance"],
    implementationStatus: "partial",
    offlineBehaviour: "cached_only",
    existingArtifacts: [
      "OPS trust router",
      "OrganisationTrustProfilePage.tsx",
      "AdminDashboard (freshness/staleness)",
    ],
    gapNote:
      "Trust scores exist in OPS. Search ranking does not yet incorporate trust signals — results are ranked by text relevance only.",
    privacyNote: null,
    constitutionalConstraint:
      "Trust scores must come from OPS — never hardcoded or inferred.",
  },
  {
    id: "county-filtered-search",
    modality: "text",
    label: "County-Filtered Search",
    description:
      "Filter search results to show county-specific services and procedures based on user preference.",
    corpusCoverage: ["workflows", "organisations", "locations"],
    rankingSignals: ["county_relevance", "text_relevance"],
    implementationStatus: "partial",
    offlineBehaviour: "cached_only",
    existingArtifacts: [
      "profile router (county preference)",
      "LocationFinder.tsx",
    ],
    gapNote:
      "County preference is stored. Search does not yet filter by county — all results are returned regardless of county.",
    privacyNote: null,
    constitutionalConstraint: null,
  },
  {
    id: "search-autocomplete",
    modality: "text",
    label: "Autocomplete & Suggestions",
    description:
      "Real-time autocomplete suggestions as the user types, drawn from the CKM taxonomy.",
    corpusCoverage: ["workflows", "life_events", "categories"],
    rankingSignals: ["text_relevance", "popularity"],
    implementationStatus: "planned",
    offlineBehaviour: "unavailable",
    existingArtifacts: [],
    gapNote:
      "Autocomplete requires a dedicated suggestions endpoint. Not yet implemented.",
    privacyNote:
      "Partial queries must not be logged without consent.",
    constitutionalConstraint: null,
  },
  {
    id: "notice-search",
    modality: "text",
    label: "Notice Board Search",
    description:
      "Search trusted notices by keyword, institution, category, and date.",
    corpusCoverage: ["notices"],
    rankingSignals: ["recency", "verification_status", "text_relevance"],
    implementationStatus: "implemented",
    offlineBehaviour: "cached_only",
    existingArtifacts: [
      "NoticeInbox.tsx",
      "server/routers/notices.ts",
    ],
    gapNote: null,
    privacyNote: null,
    constitutionalConstraint:
      "Notices must come from verified sources only — never user-generated.",
  },
  {
    id: "voice-search",
    modality: "voice",
    label: "Voice Search",
    description:
      "Microphone-based voice input for search queries using the Web Speech API.",
    corpusCoverage: ["workflows", "life_events", "organisations"],
    rankingSignals: ["text_relevance"],
    implementationStatus: "planned",
    offlineBehaviour: "unavailable",
    existingArtifacts: [
      "useVoiceNavigation.ts (navigation only)",
    ],
    gapNote:
      "Voice navigation hook exists. Voice search requires a separate speech-to-text integration and a privacy consent gate.",
    privacyNote:
      "Audio input must never be stored or transmitted without explicit consent.",
    constitutionalConstraint: null,
  },
  {
    id: "natural-language-search",
    modality: "natural_language",
    label: "Natural Language Query",
    description:
      "Parse natural language questions (e.g. 'How do I register a business in Nairobi?') into structured intent + context.",
    corpusCoverage: ["workflows", "life_events", "organisations", "laws"],
    rankingSignals: ["text_relevance", "archetype_relevance", "county_relevance"],
    implementationStatus: "partial",
    offlineBehaviour: "unavailable",
    existingArtifacts: [
      "ContextIntakePage.tsx",
      "OrchestratorPage.tsx",
      "UDRE execute (context-aware)",
    ],
    gapNote:
      "Context intake + UDRE provides structured intent resolution. Free-form NL query parsing not yet implemented.",
    privacyNote: null,
    constitutionalConstraint:
      "NL parsing must not fabricate intent mappings — unrecognised queries must surface an honest gap.",
  },
  {
    id: "semantic-search",
    modality: "semantic",
    label: "Semantic / Embedding Search",
    description:
      "Vector-embedding-based semantic search for conceptually similar results beyond keyword matching.",
    corpusCoverage: ["workflows", "articles", "laws"],
    rankingSignals: ["text_relevance", "trust_score"],
    implementationStatus: "missing",
    offlineBehaviour: "unavailable",
    existingArtifacts: [],
    gapNote:
      "Semantic search not implemented. Requires vector embedding infrastructure and privacy review.",
    privacyNote:
      "Query embeddings must not be stored or used for profiling without consent.",
    constitutionalConstraint: null,
  },
  {
    id: "image-ocr-search",
    modality: "image_ocr",
    label: "Image / OCR Document Search",
    description:
      "Extract text from a photographed document and search for matching workflows or requirements.",
    corpusCoverage: ["workflows", "documents"],
    rankingSignals: ["text_relevance"],
    implementationStatus: "missing",
    offlineBehaviour: "unavailable",
    existingArtifacts: [],
    gapNote:
      "OCR search not implemented. Requires privacy impact assessment and camera permission design.",
    privacyNote:
      "Document images must never be stored without explicit consent and a clear retention policy.",
    constitutionalConstraint: null,
  },
  {
    id: "barcode-qr-search",
    modality: "barcode_qr",
    label: "Barcode / QR Code Search",
    description:
      "Scan a QR code or barcode to look up a service, journey, or document reference.",
    corpusCoverage: ["workflows", "documents", "organisations"],
    rankingSignals: ["text_relevance"],
    implementationStatus: "missing",
    offlineBehaviour: "unavailable",
    existingArtifacts: [],
    gapNote:
      "QR/barcode search not implemented. Requires camera permission and offline fallback design.",
    privacyNote:
      "Camera access requires explicit permission. No image data is stored.",
    constitutionalConstraint: null,
  },
  {
    id: "personalised-search",
    modality: "personalised",
    label: "Personalised Search",
    description:
      "Rank results based on the user's archetype, county preference, journey history, and saved items.",
    corpusCoverage: ["workflows", "life_events", "organisations", "notices"],
    rankingSignals: [
      "archetype_relevance",
      "county_relevance",
      "popularity",
      "text_relevance",
    ],
    implementationStatus: "partial",
    offlineBehaviour: "cached_only",
    existingArtifacts: [
      "profile router (archetype, county)",
      "MyJourneys.tsx (history)",
    ],
    gapNote:
      "Profile data exists. Personalised ranking not yet wired into search results.",
    privacyNote:
      "Personalisation must be consent-aware. Users must be able to opt out.",
    constitutionalConstraint: null,
  },
  {
    id: "offline-search",
    modality: "offline",
    label: "Offline Search",
    description:
      "Search within downloaded offline packs without network connectivity.",
    corpusCoverage: ["workflows", "articles"],
    rankingSignals: ["offline_availability", "text_relevance"],
    implementationStatus: "partial",
    offlineBehaviour: "full",
    existingArtifacts: [
      "OfflinePacks.tsx",
      "server/routers/offline.ts",
    ],
    gapNote:
      "Offline packs are downloadable. In-pack search index not yet implemented.",
    privacyNote: null,
    constitutionalConstraint:
      "Offline content must be labelled with its last-updated date.",
  },
];

// ── Corpus coverage summary ───────────────────────────────────────────────────

export function getCorpusCoverageStats(): Record<
  SearchCorpusType,
  { implemented: number; partial: number; planned: number; missing: number }
> {
  const stats = {} as Record<
    SearchCorpusType,
    { implemented: number; partial: number; planned: number; missing: number }
  >;
  for (const ct of SEARCH_CORPUS_TYPES) {
    stats[ct] = { implemented: 0, partial: 0, planned: 0, missing: 0 };
  }
  for (const entry of SEARCH_CAPABILITY_CATALOG) {
    for (const ct of entry.corpusCoverage) {
      stats[ct][entry.implementationStatus]++;
    }
  }
  return stats;
}

export function getSearchStats(): {
  total: number;
  implemented: number;
  partial: number;
  planned: number;
  missing: number;
} {
  let implemented = 0, partial = 0, planned = 0, missing = 0;
  for (const e of SEARCH_CAPABILITY_CATALOG) {
    if (e.implementationStatus === "implemented") implemented++;
    else if (e.implementationStatus === "partial") partial++;
    else if (e.implementationStatus === "planned") planned++;
    else missing++;
  }
  return {
    total: SEARCH_CAPABILITY_CATALOG.length,
    implemented,
    partial,
    planned,
    missing,
  };
}

export function isSearchModality(v: string): v is SearchModality {
  return SEARCH_MODALITIES.includes(v as SearchModality);
}

export function isSearchCorpusType(v: string): v is SearchCorpusType {
  return SEARCH_CORPUS_TYPES.includes(v as SearchCorpusType);
}
