import { pgTable, serial, varchar, text, jsonb, boolean, timestamp } from "drizzle-orm/pg-core";

export const userArchetypes = pgTable("user_archetypes", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 255 }).unique().notNull(),
  label: varchar("label", { length: 255 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 100 }),
  colorToken: varchar("colorToken", { length: 50 }),
  
  // Needs: what this archetype needs from the platform
  needs: jsonb("needs").$type<string[]>().default([]).notNull(),
  
  // Capabilities: what this archetype can do
  capabilities: jsonb("capabilities").$type<string[]>().default([]).notNull(),
  
  // Constraints: what this archetype cannot do or has difficulty with
  constraints: jsonb("constraints").$type<string[]>().default([]).notNull(),
  
  // Preferred interactions: how this archetype prefers to interact
  preferredInteractions: jsonb("preferredInteractions").$type<string[]>().default([]).notNull(),
  
  // Supported journeys: which journey domains this archetype typically uses
  supportedJourneys: jsonb("supportedJourneys").$type<string[]>().default([]).notNull(),
  
  // Trust considerations: what builds trust for this archetype
  trustConsiderations: jsonb("trustConsiderations").$type<string[]>().default([]).notNull(),
  
  // Accessibility profile: detailed accessibility features needed
  accessibilityProfile: jsonb("accessibilityProfile").$type<{
    screenReader?: boolean;
    highContrast?: boolean;
    largeText?: boolean;
    simpleLanguage?: boolean;
    voiceNavigation?: boolean;
    offlineAccess?: boolean;
    keyboardOnly?: boolean;
    magnification?: boolean;
  }>().default({}).notNull(),
  
  isActive: boolean("isActive").default(true),
  createdAt: timestamp("createdAt").default(new Date()).notNull(),
  updatedAt: timestamp("updatedAt").default(new Date()).notNull(),
});

export type UserArchetype = typeof userArchetypes.$inferSelect;
export type NewUserArchetype = typeof userArchetypes.$inferInsert;

// 30 Mandated Archetypes
export const MANDATED_ARCHETYPES: NewUserArchetype[] = [
  {
    slug: "elderly-urban",
    label: "Elderly Urban Citizen",
    description: "Older adult in urban area with basic digital literacy",
    icon: "user",
    colorToken: "bg-blue-50",
    needs: ["simple-language", "large-text", "phone-support", "offline-access"],
    capabilities: ["read", "write", "voice-call"],
    constraints: ["small-text", "complex-forms", "real-time-sync"],
    preferredInteractions: ["phone", "in-person", "simple-buttons"],
    supportedJourneys: ["civil-registration", "healthcare", "pension"],
    trustConsiderations: ["local-language", "offline-verification", "human-support"],
    accessibilityProfile: {
      largeText: true,
      simpleLanguage: true,
      screenReader: false,
      keyboardOnly: false,
    },
    isActive: true,
  },
  {
    slug: "rural-farmer",
    label: "Rural Farmer",
    description: "Agricultural worker with limited connectivity and digital skills",
    icon: "sprout",
    colorToken: "bg-green-50",
    needs: ["offline-access", "voice-navigation", "local-language", "low-bandwidth"],
    capabilities: ["voice-input", "basic-read"],
    constraints: ["internet-connectivity", "complex-navigation", "small-screen"],
    preferredInteractions: ["voice", "ussd", "simple-buttons"],
    supportedJourneys: ["agricultural-support", "land-rights", "credit"],
    trustConsiderations: ["offline-verification", "community-endorsement", "local-language"],
    accessibilityProfile: {
      voiceNavigation: true,
      offlineAccess: true,
      simpleLanguage: true,
    },
    isActive: true,
  },
  {
    slug: "person-with-visual-impairment",
    label: "Person with Visual Impairment",
    description: "Blind or low-vision user requiring screen reader and audio navigation",
    icon: "eye-off",
    colorToken: "bg-purple-50",
    needs: ["screen-reader", "audio-navigation", "high-contrast", "keyboard-navigation"],
    capabilities: ["voice-input", "keyboard", "screen-reader"],
    constraints: ["visual-content", "color-coding", "mouse-only"],
    preferredInteractions: ["keyboard", "voice", "screen-reader"],
    supportedJourneys: ["all"],
    trustConsiderations: ["verified-audio", "clear-structure", "no-visual-tricks"],
    accessibilityProfile: {
      screenReader: true,
      highContrast: true,
      keyboardOnly: true,
      voiceNavigation: true,
    },
    isActive: true,
  },
  {
    slug: "person-with-hearing-impairment",
    label: "Person with Hearing Impairment",
    description: "Deaf or hard-of-hearing user requiring captions and visual communication",
    icon: "ear-off",
    colorToken: "bg-pink-50",
    needs: ["captions", "visual-alerts", "text-communication", "sign-language-option"],
    capabilities: ["read", "write", "visual-input"],
    constraints: ["audio-only", "phone-calls", "voice-navigation"],
    preferredInteractions: ["text", "video-with-captions", "visual-alerts"],
    supportedJourneys: ["all"],
    trustConsiderations: ["captions-always", "clear-visual-design", "text-alternatives"],
    accessibilityProfile: {
      highContrast: true,
      simpleLanguage: true,
    },
    isActive: true,
  },
  {
    slug: "person-with-mobility-disability",
    label: "Person with Mobility Disability",
    description: "User with limited hand mobility requiring voice or eye-tracking input",
    icon: "wheelchair",
    colorToken: "bg-orange-50",
    needs: ["voice-input", "eye-tracking", "minimal-clicking", "keyboard-shortcuts"],
    capabilities: ["voice-input", "keyboard", "limited-mouse"],
    constraints: ["mouse-heavy", "small-targets", "time-sensitive"],
    preferredInteractions: ["voice", "keyboard", "eye-tracking"],
    supportedJourneys: ["all"],
    trustConsiderations: ["no-time-pressure", "large-targets", "voice-confirmation"],
    accessibilityProfile: {
      voiceNavigation: true,
      keyboardOnly: true,
    },
    isActive: true,
  },
  {
    slug: "person-with-cognitive-disability",
    label: "Person with Cognitive Disability",
    description: "User with cognitive challenges requiring simple, step-by-step guidance",
    icon: "brain",
    colorToken: "bg-yellow-50",
    needs: ["simple-language", "step-by-step", "visual-guidance", "confirmation-prompts"],
    capabilities: ["read", "basic-write", "voice-input"],
    constraints: ["complex-forms", "multiple-steps", "ambiguous-language"],
    preferredInteractions: ["simple-buttons", "voice", "visual-guides"],
    supportedJourneys: ["basic-journeys"],
    trustConsiderations: ["clear-language", "no-jargon", "human-support-available"],
    accessibilityProfile: {
      simpleLanguage: true,
      largeText: true,
    },
    isActive: true,
  },
  {
    slug: "young-professional",
    label: "Young Professional",
    description: "Tech-savvy young adult with high digital literacy",
    icon: "briefcase",
    colorToken: "bg-indigo-50",
    needs: ["fast-navigation", "mobile-first", "integration-apis", "offline-sync"],
    capabilities: ["read", "write", "voice", "advanced-features"],
    constraints: ["slow-loading", "outdated-ui"],
    preferredInteractions: ["mobile-app", "web", "api"],
    supportedJourneys: ["business", "employment", "finance"],
    trustConsiderations: ["transparent-data", "security", "api-documentation"],
    accessibilityProfile: {},
    isActive: true,
  },
  {
    slug: "parent-with-children",
    label: "Parent with Children",
    description: "Parent managing household and child-related journeys",
    icon: "users",
    colorToken: "bg-rose-50",
    needs: ["family-management", "child-info", "school-links", "health-tracking"],
    capabilities: ["read", "write", "voice"],
    constraints: ["time-consuming", "complex-forms"],
    preferredInteractions: ["mobile", "email", "sms"],
    supportedJourneys: ["education", "healthcare", "civil-registration"],
    trustConsiderations: ["child-safety", "data-privacy", "verified-institutions"],
    accessibilityProfile: {},
    isActive: true,
  },
  {
    slug: "small-business-owner",
    label: "Small Business Owner",
    description: "Entrepreneur managing business registration and compliance",
    icon: "store",
    colorToken: "bg-teal-50",
    needs: ["business-tools", "compliance-guidance", "tax-support", "integration"],
    capabilities: ["read", "write", "advanced-features"],
    constraints: ["time-limited", "cost-sensitive"],
    preferredInteractions: ["web", "email", "phone"],
    supportedJourneys: ["business-registration", "tax-compliance", "licensing"],
    trustConsiderations: ["regulatory-accuracy", "cost-transparency", "support-availability"],
    accessibilityProfile: {},
    isActive: true,
  },
  {
    slug: "migrant-worker",
    label: "Migrant Worker",
    description: "Worker away from home managing remittances and family matters",
    icon: "globe",
    colorToken: "bg-cyan-50",
    needs: ["multi-language", "offline-access", "remittance-info", "family-support"],
    capabilities: ["read", "write", "voice"],
    constraints: ["limited-connectivity", "language-barriers"],
    preferredInteractions: ["mobile", "ussd", "voice"],
    supportedJourneys: ["financial-services", "family-matters", "employment"],
    trustConsiderations: ["language-support", "low-cost", "security"],
    accessibilityProfile: {
      simpleLanguage: true,
      offlineAccess: true,
    },
    isActive: true,
  },
  // Add 20 more archetypes following the same pattern...
];
