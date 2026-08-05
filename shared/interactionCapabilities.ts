/**
 * Volume I — Chapter 5: Universal Interaction Model
 *
 * Canonical interaction capability matrix.
 * Governs which interaction modes are available, their implementation status,
 * required accessibility flags, and offline behaviour.
 *
 * This catalog is a capability reference — it does not collect or infer
 * user behaviour. It is used by the navigation engine and accessibility
 * surfaces to declare supported modes honestly.
 *
 * Implementation rule: modes with status "planned" or "missing" MUST
 * surface an honest gap message — never simulate capability that is absent.
 */

export const INTERACTION_MODE_STATUSES = [
  "available",
  "partial",
  "planned",
  "missing",
] as const;
export type InteractionModeStatus = (typeof INTERACTION_MODE_STATUSES)[number];

export const INTERACTION_CATEGORIES = [
  "touch_web",
  "search",
  "maps_location",
  "offline",
  "accessibility",
  "voice",
  "camera_ocr",
  "multilingual",
  "anonymous_guest",
  "ai_conversation",
  "notifications",
] as const;
export type InteractionCategory = (typeof INTERACTION_CATEGORIES)[number];

export const OFFLINE_BEHAVIOURS = [
  "full",
  "read_only",
  "cached_only",
  "unavailable",
  "graceful_degradation",
] as const;
export type OfflineBehaviour = (typeof OFFLINE_BEHAVIOURS)[number];

export interface InteractionCapabilityEntry {
  id: string;
  category: InteractionCategory;
  label: string;
  description: string;
  status: InteractionModeStatus;
  offlineBehaviour: OfflineBehaviour;
  accessibilityFlags: string[];
  existingArtifacts: string[];
  gapNote: string | null;
  privacyNote: string | null;
}

/**
 * The canonical interaction capability matrix.
 * Each entry represents a specific interaction mode or capability.
 */
export const INTERACTION_CAPABILITY_MATRIX: InteractionCapabilityEntry[] = [
  // ── Touch / Web ──────────────────────────────────────────────────────────
  {
    id: "touch-tap-navigation",
    category: "touch_web",
    label: "Touch & Tap Navigation",
    description: "Standard touch and click navigation across all pages and components.",
    status: "available",
    offlineBehaviour: "full",
    accessibilityFlags: [],
    existingArtifacts: ["AppLayout.tsx", "Navigate.tsx", "App.tsx"],
    gapNote: null,
    privacyNote: null,
  },
  {
    id: "keyboard-navigation",
    category: "touch_web",
    label: "Keyboard Navigation",
    description: "Full keyboard navigation with skip-to-content, focus management, and ARIA landmarks.",
    status: "partial",
    offlineBehaviour: "full",
    accessibilityFlags: ["screen_reader"],
    existingArtifacts: ["AppLayout.tsx (skip-to-content)", "index.css (focus-visible)"],
    gapNote: "Focus trap in modals and drawer components requires verification.",
    privacyNote: null,
  },
  {
    id: "responsive-layout",
    category: "touch_web",
    label: "Responsive Layout",
    description: "Mobile-first responsive layout adapting from 320px to 1920px viewport widths.",
    status: "available",
    offlineBehaviour: "full",
    accessibilityFlags: [],
    existingArtifacts: ["AppLayout.tsx", "index.css", "tailwind.config.ts"],
    gapNote: null,
    privacyNote: null,
  },

  // ── Search ───────────────────────────────────────────────────────────────
  {
    id: "universal-text-search",
    category: "search",
    label: "Universal Text Search",
    description: "Cross-entity text search across workflows, organisations, laws, articles, and categories.",
    status: "available",
    offlineBehaviour: "cached_only",
    accessibilityFlags: [],
    existingArtifacts: ["UniversalSearch.tsx", "udre.query", "server/routers/udre.ts"],
    gapNote: null,
    privacyNote: null,
  },
  {
    id: "search-facet-filters",
    category: "search",
    label: "Search Facet Filters",
    description: "Filter search results by entity type (Processes, Life Events, Articles, Categories).",
    status: "available",
    offlineBehaviour: "cached_only",
    accessibilityFlags: [],
    existingArtifacts: ["UniversalSearch.tsx (URL state + facets)"],
    gapNote: null,
    privacyNote: null,
  },
  {
    id: "search-autocomplete",
    category: "search",
    label: "Search Autocomplete & Suggestions",
    description: "Real-time autocomplete suggestions as the user types in the search box.",
    status: "planned",
    offlineBehaviour: "unavailable",
    accessibilityFlags: [],
    existingArtifacts: [],
    gapNote: "Autocomplete requires a dedicated suggestions endpoint. Not yet implemented.",
    privacyNote: "Suggestions must not log partial queries without consent.",
  },
  {
    id: "voice-search",
    category: "search",
    label: "Voice Search",
    description: "Microphone-based voice input for search queries.",
    status: "planned",
    offlineBehaviour: "unavailable",
    accessibilityFlags: ["voice_navigation"],
    existingArtifacts: ["useVoiceNavigation.ts (navigation only, not search)"],
    gapNote: "Voice search requires Web Speech API integration and a privacy consent gate.",
    privacyNote: "Audio input must never be stored or transmitted without explicit consent.",
  },

  // ── Maps / Location ──────────────────────────────────────────────────────
  {
    id: "location-finder",
    category: "maps_location",
    label: "Location Finder",
    description: "Find service offices, courts, and government facilities by county or GPS.",
    status: "available",
    offlineBehaviour: "cached_only",
    accessibilityFlags: [],
    existingArtifacts: ["LocationFinder.tsx", "CKM location data"],
    gapNote: null,
    privacyNote: "GPS access requires browser permission prompt. Location is never stored without consent.",
  },
  {
    id: "county-context",
    category: "maps_location",
    label: "County Context Preference",
    description: "User can set a preferred county to filter service information.",
    status: "available",
    offlineBehaviour: "full",
    accessibilityFlags: [],
    existingArtifacts: ["server/county.test.ts", "profile router"],
    gapNote: null,
    privacyNote: null,
  },

  // ── Offline ──────────────────────────────────────────────────────────────
  {
    id: "offline-packs",
    category: "offline",
    label: "Downloadable Offline Packs",
    description: "Pre-packaged knowledge packs for offline use without network connectivity.",
    status: "available",
    offlineBehaviour: "full",
    accessibilityFlags: ["offline"],
    existingArtifacts: ["OfflinePacks.tsx", "server/routers/offline.ts"],
    gapNote: null,
    privacyNote: null,
  },
  {
    id: "service-worker-cache",
    category: "offline",
    label: "Service Worker Caching",
    description: "Progressive web app service worker for caching static assets and API responses.",
    status: "planned",
    offlineBehaviour: "graceful_degradation",
    accessibilityFlags: ["offline"],
    existingArtifacts: [],
    gapNote: "Service worker not yet implemented. Offline experience relies on downloaded packs only.",
    privacyNote: null,
  },

  // ── Accessibility ────────────────────────────────────────────────────────
  {
    id: "screen-reader-support",
    category: "accessibility",
    label: "Screen Reader Support",
    description: "ARIA labels, roles, live regions, and semantic HTML for screen reader compatibility.",
    status: "partial",
    offlineBehaviour: "full",
    accessibilityFlags: ["screen_reader"],
    existingArtifacts: ["AppLayout.tsx (ARIA landmarks)", "GuidanceDisclosure.tsx"],
    gapNote: "Systematic WCAG 2.1 AA audit not yet completed. Modal focus traps need verification.",
    privacyNote: null,
  },
  {
    id: "large-text-mode",
    category: "accessibility",
    label: "Large Text & High Contrast",
    description: "Respects OS-level large text and prefers-contrast media queries.",
    status: "partial",
    offlineBehaviour: "full",
    accessibilityFlags: ["large_text", "high_contrast"],
    existingArtifacts: ["AccessibilityHub.tsx", "index.css"],
    gapNote: "High-contrast CSS theme not yet implemented as a toggle. OS preference respected only.",
    privacyNote: null,
  },
  {
    id: "low-literacy-mode",
    category: "accessibility",
    label: "Simplified Language Mode",
    description: "Plain-language summaries and simplified content variants for low-literacy users.",
    status: "partial",
    offlineBehaviour: "full",
    accessibilityFlags: ["low_literacy", "simplified_language"],
    existingArtifacts: ["AccessibilityHub.tsx (readingLevel preference)", "inclusive_content_variants schema"],
    gapNote: "Content variants require editorial population. UI toggle exists but content coverage is incomplete.",
    privacyNote: null,
  },
  {
    id: "assisted-entry",
    category: "accessibility",
    label: "Assisted Entry Mode",
    description: "Simplified form flows with helper text and confirmation steps for users needing assistance.",
    status: "planned",
    offlineBehaviour: "full",
    accessibilityFlags: ["assisted_entry"],
    existingArtifacts: [],
    gapNote: "Assisted entry mode not yet implemented. Planned as a journey-level configuration.",
    privacyNote: null,
  },

  // ── Voice ────────────────────────────────────────────────────────────────
  {
    id: "voice-navigation",
    category: "voice",
    label: "Voice Navigation Commands",
    description: "Navigate the application using voice commands (go to, search, back, help).",
    status: "partial",
    offlineBehaviour: "unavailable",
    accessibilityFlags: ["voice_navigation"],
    existingArtifacts: ["useVoiceNavigation.ts", "NavigationUtilityBar.tsx"],
    gapNote: "Basic voice navigation hook exists. Full command coverage and error recovery not yet verified.",
    privacyNote: "Voice input is processed locally via Web Speech API. No audio is transmitted.",
  },

  // ── Camera / OCR ─────────────────────────────────────────────────────────
  {
    id: "qr-code-scanning",
    category: "camera_ocr",
    label: "QR Code Scanning",
    description: "Scan QR codes to resume journeys or access service information.",
    status: "missing",
    offlineBehaviour: "unavailable",
    accessibilityFlags: [],
    existingArtifacts: [],
    gapNote: "QR scanning not implemented. Requires camera permission, privacy design, and offline fallback.",
    privacyNote: "Camera access requires explicit permission. No image data is stored.",
  },
  {
    id: "ocr-document-scan",
    category: "camera_ocr",
    label: "Document OCR Scanning",
    description: "Scan physical documents to extract text for form pre-fill or document verification.",
    status: "missing",
    offlineBehaviour: "unavailable",
    accessibilityFlags: [],
    existingArtifacts: [],
    gapNote: "OCR not implemented. Requires privacy impact assessment before implementation.",
    privacyNote: "Document images must never be stored without explicit consent and a clear retention policy.",
  },

  // ── Multilingual ─────────────────────────────────────────────────────────
  {
    id: "english-kiswahili",
    category: "multilingual",
    label: "English / Kiswahili Language Toggle",
    description: "Switch between English and Kiswahili for all UI text and content.",
    status: "partial",
    offlineBehaviour: "full",
    accessibilityFlags: [],
    existingArtifacts: ["AccessibilityHub.tsx (preferredLanguage)", "inclusion_profiles schema"],
    gapNote: "UI toggle exists. Full Kiswahili content translation not yet complete.",
    privacyNote: null,
  },

  // ── Anonymous / Guest ────────────────────────────────────────────────────
  {
    id: "anonymous-discovery",
    category: "anonymous_guest",
    label: "Anonymous Public Discovery",
    description: "Full knowledge browsing, search, and journey preview without requiring login.",
    status: "available",
    offlineBehaviour: "cached_only",
    accessibilityFlags: [],
    existingArtifacts: ["publicProcedure in all CKM/UDRE/search routers", "App.tsx public routes"],
    gapNote: null,
    privacyNote: "No user data is collected during anonymous browsing.",
  },
  {
    id: "guest-journey-start",
    category: "anonymous_guest",
    label: "Guest Journey Start",
    description: "Start a journey without an account; prompted to save progress when logging in.",
    status: "partial",
    offlineBehaviour: "cached_only",
    accessibilityFlags: [],
    existingArtifacts: ["JourneyView.tsx", "ResumeJourney.tsx (resume by code)"],
    gapNote: "Resume-by-code supports cross-device continuity but anonymous local state is not persisted.",
    privacyNote: null,
  },

  // ── AI Conversation ──────────────────────────────────────────────────────
  {
    id: "ai-guidance-disclosure",
    category: "ai_conversation",
    label: "AI Guidance with Disclosure",
    description: "AI-assisted guidance with mandatory disclosure of AI involvement and human authority.",
    status: "available",
    offlineBehaviour: "unavailable",
    accessibilityFlags: [],
    existingArtifacts: ["GuidanceDisclosure.tsx", "useHumanNavigationContract.ts", "useHumanNavigationDisclosureTelemetry.ts"],
    gapNote: null,
    privacyNote: "AI guidance is clearly labelled. Users can always access the non-AI path.",
  },
  {
    id: "ai-chat-assistant",
    category: "ai_conversation",
    label: "Conversational AI Assistant",
    description: "Natural language chat interface for navigating services and answering questions.",
    status: "planned",
    offlineBehaviour: "unavailable",
    accessibilityFlags: [],
    existingArtifacts: [],
    gapNote: "Conversational AI not yet implemented. Requires disclosure, fallback, and no-fabrication contracts.",
    privacyNote: "Conversation history must not be stored without consent. AI must never fabricate legal advice.",
  },

  // ── Notifications ────────────────────────────────────────────────────────
  {
    id: "in-app-notices",
    category: "notifications",
    label: "In-App Notice Board",
    description: "Trusted notices from verified government and regulatory sources.",
    status: "available",
    offlineBehaviour: "cached_only",
    accessibilityFlags: [],
    existingArtifacts: ["NoticeInbox.tsx", "NoticeDetail.tsx", "server/routers/notices.ts"],
    gapNote: null,
    privacyNote: null,
  },
  {
    id: "push-notifications",
    category: "notifications",
    label: "Push Notifications",
    description: "Browser push notifications for deadline reminders and notice updates.",
    status: "planned",
    offlineBehaviour: "unavailable",
    accessibilityFlags: [],
    existingArtifacts: [],
    gapNote: "Push notifications not yet implemented. Requires explicit opt-in consent.",
    privacyNote: "Push notification tokens must never be shared with third parties.",
  },
];

// ── Type guards and helpers ───────────────────────────────────────────────────

export function isInteractionCategory(v: string): v is InteractionCategory {
  return INTERACTION_CATEGORIES.includes(v as InteractionCategory);
}

export function isInteractionModeStatus(v: string): v is InteractionModeStatus {
  return INTERACTION_MODE_STATUSES.includes(v as InteractionModeStatus);
}

export function getCapabilitiesByCategory(
  category: InteractionCategory
): InteractionCapabilityEntry[] {
  return INTERACTION_CAPABILITY_MATRIX.filter((e) => e.category === category);
}

export function getCapabilitiesByStatus(
  status: InteractionModeStatus
): InteractionCapabilityEntry[] {
  return INTERACTION_CAPABILITY_MATRIX.filter((e) => e.status === status);
}

export function getCapabilityById(id: string): InteractionCapabilityEntry | undefined {
  return INTERACTION_CAPABILITY_MATRIX.find((e) => e.id === id);
}

export function getCategoryStats(): Record<
  InteractionCategory,
  Record<InteractionModeStatus, number>
> {
  const stats = {} as Record<InteractionCategory, Record<InteractionModeStatus, number>>;
  for (const cat of INTERACTION_CATEGORIES) {
    stats[cat] = { available: 0, partial: 0, planned: 0, missing: 0 };
  }
  for (const entry of INTERACTION_CAPABILITY_MATRIX) {
    stats[entry.category][entry.status]++;
  }
  return stats;
}
