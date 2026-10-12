import {
  serial,
  bigserial,
  integer,
  pgTable,
  text,
  timestamp,
  varchar,
  json,
  boolean,
  real,
  decimal,
  date,
  uuid,
  primaryKey,
  unique,
  uniqueIndex,
  index,
  check,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql as rawSql } from "drizzle-orm";

// ─── Core Users ────────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: text("role").default("user").notNull(), // "user" | "admin"
  // Profile fields
  county: varchar("county", { length: 100 }),
  lifeStage: varchar("lifeStage", { length: 64 }),
  preferredLanguage: varchar("preferredLanguage", { length: 16 }).default("en"),
  phoneNumber: varchar("phoneNumber", { length: 20 }),
  // Local email/password authentication -- nullable, additive. An account
  // created via the external OAuth portal (the platform's existing,
  // primary sign-in method) never has these set; only accounts created
  // through the new local register/login flow do. passwordHash uses
  // scrypt (see server/_core/password.ts), never stored/logged in plain
  // text. The reset token is stored as a SHA-256 hash of the raw token
  // actually given to the user, so a database read alone can never be
  // used to reset a password.
  passwordHash: varchar("passwordHash", { length: 255 }),
  passwordResetTokenHash: varchar("passwordResetTokenHash", { length: 128 }),
  passwordResetExpiresAt: timestamp("passwordResetExpiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Household Members & Delegated Access ──────────────────────────────────────
export const householdMembers = pgTable("household_members", {
  id: serial("id").primaryKey(),
  ownerId: integer("ownerId").notNull(), // the account holder
  memberName: text("memberName").notNull(),
  relationship: varchar("relationship", { length: 64 }).notNull(), // spouse, child, parent, sibling, ward, etc.
  dateOfBirth: varchar("dateOfBirth", { length: 20 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HouseholdMember = typeof householdMembers.$inferSelect;

export const delegations = pgTable("delegations", {
  id: serial("id").primaryKey(),
  delegatorId: integer("delegatorId").notNull(), // person being acted for
  delegateId: integer("delegateId").notNull(), // person acting on their behalf
  scope: json("scope").$type<string[]>().notNull(), // ["all"] or ["healthcare","legal"]
  expiresAt: timestamp("expiresAt"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Journey Templates (Knowledge Base) ────────────────────────────────────────
export const journeyTemplates = pgTable("journey_templates", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  title: text("title").notNull(),
  domain: varchar("domain", { length: 64 }).notNull(), // government, legal, healthcare, etc.
  situationTriggers: json("situationTriggers").$type<string[]>().notNull(), // keywords/phrases
  description: text("description").notNull(),
  jurisdiction: varchar("jurisdiction", { length: 64 }).default("KE").notNull(),
  estimatedDays: integer("estimatedDays"),
  complexity: text("complexity").default("moderate"), // "simple" | "moderate" | "complex"
  tags: json("tags").$type<string[]>(),
  isActive: boolean("isActive").default(true).notNull(),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  verifiedBy: text("verifiedBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type JourneyTemplate = typeof journeyTemplates.$inferSelect;

// ─── Journey Nodes (Action Steps within a Template) ────────────────────────────
export const journeyNodes = pgTable("journey_nodes", {
  id: serial("id").primaryKey(),
  templateId: integer("templateId").notNull(),
  stepNumber: integer("stepNumber").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  institution: text("institution").notNull(), // e.g. "Huduma Centre, Nairobi"
  institutionType: varchar("institutionType", { length: 64 }), // government, court, hospital, etc.
  requiredDocuments: json("requiredDocuments").$type<string[]>().notNull(),
  fees: json("fees").$type<{ label: string; amount: string; currency: string }[]>(),
  estimatedDays: integer("estimatedDays"),
  deadline: text("deadline"), // e.g. "Within 6 months of birth"
  commonFailureModes: json("commonFailureModes").$type<string[]>(),
  tips: json("tips").$type<string[]>(),
  officeAddress: text("officeAddress"),
  officeHours: text("officeHours"),
  phoneNumber: text("phoneNumber"),
  website: text("website"),
  bestTimeToVisit: text("bestTimeToVisit"), // e.g. "7:00 AM – 9:00 AM"
  peakHours: text("peakHours"),             // e.g. "11:00 AM – 2:00 PM" (to avoid)
  // Provenance
  sourceUrl: text("sourceUrl"),
  sourceName: text("sourceName"),
  verificationTier: text("verificationTier").default("verified"), // "official" | "verified" | "community" | "unverified"
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  // Branching
  isBranchPoint: boolean("isBranchPoint").default(false),
  branchCondition: text("branchCondition"), // e.g. "born_in_hospital"
  nextNodeIds: json("nextNodeIds").$type<number[]>(), // for graph traversal
  isOptional: boolean("isOptional").default(false),
  // Official forms referenced by this step (e.g. ["BN2"], ["CR1","CR2","CR8"]) — resolved against officialForms.formCode
  relatedFormCodes: json("relatedFormCodes").$type<string[]>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type JourneyNode = typeof journeyNodes.$inferSelect;

// ─── Active Journey Instances (User's in-progress journeys) ────────────────────
export const activeJourneys = pgTable("active_journeys", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  forMemberId: integer("forMemberId"), // null = for self, set = for household member
  templateId: integer("templateId").notNull(),
  resumeCode: varchar("resumeCode", { length: 8 }).notNull().unique(), // short human-readable code
  // State machine
  state: text("state").default("S2_JOURNEY_PRESENTED").notNull(),
  currentNodeId: integer("currentNodeId"),
  situationText: text("situationText"), // what the user originally typed
  userAnswers: json("userAnswers").$type<Record<string, string>>(), // disambiguation answers
  notes: text("notes"),
  isActive: boolean("isActive").default(true).notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type ActiveJourney = typeof activeJourneys.$inferSelect;

// ─── Action Completions (which steps a user has done) ──────────────────────────
export const actionCompletions = pgTable("action_completions", {
  id: serial("id").primaryKey(),
  journeyId: integer("journeyId").notNull(),
  nodeId: integer("nodeId").notNull(),
  userId: integer("userId").notNull(),
  completedAt: timestamp("completedAt").defaultNow().notNull(),
  notes: text("notes"),
  wasBlocked: boolean("wasBlocked").default(false),
  blockReason: text("blockReason"),
});

// ─── Official Forms (first-class knowledge object for government forms, e.g. BN2/CR1/CR2/CR8) ──
// Generic/universal naming deliberately — not scoped to any one journey domain (business, land, etc.)
export const officialForms = pgTable("official_forms", {
  id: serial("id").primaryKey(),
  formCode: varchar("formCode", { length: 32 }).notNull().unique(), // "BN2", "CR1", "CR2", "CR8"
  title: text("title").notNull(),
  purpose: text("purpose").notNull(), // plain-language explanation of what the form is for
  // Nullable, no hard FK — mirrors the codebase's existing nullable-bridge pattern to avoid
  // coupling to organization rows whose canonical identity may still be ambiguous (e.g. KRA).
  issuingOrganisationSlug: varchar("issuingOrganisationSlug", { length: 128 }),
  applicableEntityTypes: json("applicableEntityTypes").$type<string[]>(),
  applicableJourneySlugs: json("applicableJourneySlugs").$type<string[]>(),
  officialUrl: text("officialUrl"), // where to actually obtain/file the form
  sourceUrl: text("sourceUrl"),
  sourceName: text("sourceName"),
  verificationTier: text("verificationTier").default("verified"), // matches journeyNodes vocabulary
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type OfficialForm = typeof officialForms.$inferSelect;

// ─── Opportunities (Grants, Scholarships, Tenders, Funding) ────────────────────
export const opportunities = pgTable("opportunities", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull(), // "grant" | "scholarship" | "tender" | "loan" | "fellowship" | "award"
  provider: text("provider").notNull(),
  description: text("description").notNull(),
  eligibility: json("eligibility").$type<string[]>().notNull(),
  targetDomains: json("targetDomains").$type<string[]>(), // which life domains this applies to
  targetLifeStages: json("targetLifeStages").$type<string[]>(),
  amount: text("amount"), // e.g. "Up to KES 500,000"
  currency: varchar("currency", { length: 8 }).default("KES"),
  deadline: varchar("deadline", { length: 64 }),
  applicationUrl: text("applicationUrl"),
  contactEmail: text("contactEmail"),
  contactPhone: text("contactPhone"),
  county: varchar("county", { length: 100 }), // null = national
  jurisdiction: varchar("jurisdiction", { length: 8 }).default("KE"),
  isActive: boolean("isActive").default(true).notNull(),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  sourceName: text("sourceName"),
  sourceUrl: text("sourceUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Opportunity = typeof opportunities.$inferSelect;

// ─── Conversation History (AI chat turns) ──────────────────────────────────────
export const conversationMessages = pgTable("conversation_messages", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  role: text("role").notNull(), // "user" | "assistant" | "system"
  content: text("content").notNull(),
  turnType: varchar("turnType", { length: 32 }), // acknowledge, disambiguate, inform, sequence, decision, honest_gap, emergency
  groundingRef: text("groundingRef"), // reference to knowledge source
  journeyId: integer("journeyId"), // if this turn is part of a journey
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Feedback & Corrections ────────────────────────────────────────────────────
export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  journeyId: integer("journeyId"),
  nodeId: integer("nodeId"),
  type: text("type").notNull(), // "correction" | "outdated" | "helpful" | "unclear" | "other"
  message: text("message").notNull(),
  status: text("status").default("open").notNull(), // "open" | "reviewed" | "resolved"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Verification Requests (Admin Knowledge Freshness) ───────────────────────
export const verificationRequests = pgTable("verification_requests", {
  id: serial("id").primaryKey(),
  nodeId: integer("nodeId"), // null = template-level
  templateId: integer("templateId"),
  requestedBy: integer("requestedBy").notNull(), // userId
  assignedTo: integer("assignedTo"), // userId of reviewer
  priority: text("priority").default("medium").notNull(), // "low" | "medium" | "high" | "critical"
  status: text("status").default("open").notNull(), // "open" | "in_review" | "resolved" | "dismissed"
  notes: text("notes"), // what needs checking
  resolvedNotes: text("resolvedNotes"),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type VerificationRequest = typeof verificationRequests.$inferSelect;

// ─── Fee Synchronization Logs & Provenance ──────────────────────────────────────
export const feeSynchronizationLogs = pgTable("fee_synchronization_logs", {
  id: serial("id").primaryKey(),
  serviceName: varchar("serviceName", { length: 128 }).notNull().default("passport-ke"),
  sourceUrl: text("sourceUrl").notNull(),
  sourceName: text("sourceName").notNull(),
  previousFeesJson: json("previousFeesJson").notNull(),
  updatedFeesJson: json("updatedFeesJson").notNull(),
  status: varchar("status", { length: 32 }).notNull().default("verified"), // "verified" | "conflict_detected" | "stale_fallback"
  conflictNotes: text("conflictNotes"),
  syncedAt: timestamp("syncedAt").defaultNow().notNull(),
});
export type FeeSynchronizationLogRow = typeof feeSynchronizationLogs.$inferSelect;

// ─── Institution County Offices ─────────────────────────────────────────────────
export const institutionCountyOffices = pgTable("institution_county_offices", {
  id: serial("id").primaryKey(),
  institutionKey: varchar("institutionKey", { length: 128 }).notNull(), // e.g. "sha", "kra", "civil_registration"
  institutionName: text("institutionName").notNull(),                   // display name
  county: varchar("county", { length: 100 }).notNull(),                 // e.g. "Nairobi", "Mombasa"
  officeAddress: text("officeAddress"),
  phoneNumber: text("phoneNumber"),
  altPhoneNumber: text("altPhoneNumber"),
  officeHours: text("officeHours"),                                      // e.g. "8:00 AM – 5:00 PM"
  trafficLevel: text("trafficLevel").default("moderate"), // "low" | "moderate" | "high" | "very_high"
  avgWaitMinutes: integer("avgWaitMinutes"),
  serviceRate: integer("serviceRate"),                                   // percentage 0-100
  bestTimeToVisit: text("bestTimeToVisit"),
  peakHours: text("peakHours"),
  isHeadOffice: boolean("isHeadOffice").default(false).notNull(),
  website: text("website"),
  notes: text("notes"),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type InstitutionCountyOffice = typeof institutionCountyOffices.$inferSelect;

// ─── Emergency Contacts (Kenya-specific) ───────────────────────────────────────
export const emergencyContacts = pgTable("emergency_contacts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: varchar("category", { length: 64 }).notNull(), // police, medical, legal_aid, domestic_violence, mental_health
  phone: text("phone").notNull(),
  altPhone: text("altPhone"),
  description: text("description"),
  county: varchar("county", { length: 100 }), // null = national
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Taxonomy: Hierarchical Navigation Categories ─────────────────────────────
export const taxonomyCategories = pgTable("taxonomy_categories", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  parentSlug: varchar("parentSlug", { length: 128 }), // NULL = top-level
  jurisdiction: varchar("jurisdiction", { length: 8 }).notNull().default("KE"),
  label: text("label").notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 64 }).notNull().default("compass"),
  colorToken: varchar("colorToken", { length: 64 }).notNull().default("blue"),
  sortOrder: integer("sortOrder").notNull().default(0),
  isPinned: boolean("isPinned").notNull().default(false),
  isActive: boolean("isActive").notNull().default(true),
  exampleQuery: text("exampleQuery"), // example situation string for AI routing
  journeyDomain: varchar("journeyDomain", { length: 64 }), // maps to journey_templates.domain
  synonyms: json("synonyms").$type<string[]>(),
  aliases: json("aliases").$type<string[]>(),
  searchKeywords: json("searchKeywords").$type<string[]>(),
  navigationMetadata: json("navigationMetadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type TaxonomyCategory = typeof taxonomyCategories.$inferSelect;
export type InsertTaxonomyCategory = typeof taxonomyCategories.$inferInsert;

// ─── Volume I Human Intent Taxonomy ───────────────────────────────────────────
// Additive intent layer: it never replaces existing taxonomy or CKM ownership.
export const humanIntents = pgTable("human_intents", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  canonicalSlug: varchar("canonicalSlug", { length: 128 }),
  label: text("label").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  description: text("description").notNull(),
  intentType: varchar("intentType", { length: 32 }).notNull().default("transactional"), // transactional, informational, emergency, navigation, analytical, decision, verification, reporting, tracking, application, compliance
  intentStatus: varchar("intentStatus", { length: 32 }).notNull().default("active"), // active, deprecated, draft, experimental
  priority: integer("priority").notNull().default(0),
  parentIntentSlug: varchar("parentIntentSlug", { length: 128 }),
  primaryCategorySlug: varchar("primaryCategorySlug", { length: 128 }),
  relatedCategorySlugs: json("relatedCategorySlugs").$type<string[]>(),
  keywords: json("keywords").$type<string[]>(),
  synonyms: json("synonyms").$type<string[]>(),
  aliases: json("aliases").$type<string[]>(),
  naturalLanguagePhrases: json("naturalLanguagePhrases").$type<string[]>(),
  contextHints: json("contextHints"),
  confidenceThreshold: real("confidenceThreshold").notNull().default(0.85),
  disambiguationQuestions: json("disambiguationQuestions").$type<Array<{ question: string; options: Array<{ label: string; value: string; targetSlug?: string }> }>>(),
  searchPriority: integer("searchPriority").notNull().default(0),
  boostScore: real("boostScore").notNull().default(1.0),
  popularityScore: integer("popularityScore").notNull().default(0),
  resolutionCount: integer("resolutionCount").notNull().default(0),
  avgConfidenceScore: real("avgConfidenceScore").notNull().default(0.0),
  navigationTarget: text("navigationTarget"),
  candidateJourneySlugs: json("candidateJourneySlugs").$type<string[]>(),
  candidateUdreRuleCodes: json("candidateUdreRuleCodes").$type<string[]>(),
  candidateKnowledgeSlugs: json("candidateKnowledgeSlugs").$type<string[]>(),
  candidateInstitutionKeys: json("candidateInstitutionKeys").$type<string[]>(),
  candidateFacilityTypes: json("candidateFacilityTypes").$type<string[]>(),
  intentVersion: varchar("intentVersion", { length: 32 }).notNull().default("1.0.0"),
  schemaVersion: varchar("schemaVersion", { length: 32 }).notNull().default("2.0.0"),
  searchTerms: json("searchTerms").notNull(),
  taxonomyCategorySlug: varchar("taxonomyCategorySlug", { length: 128 }),
  lifecycleStatus: varchar("lifecycleStatus", { length: 32 }).notNull().default("active"),
  coverageStatus: varchar("coverageStatus", { length: 32 }).notNull().default("configured"),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type HumanIntentRow = typeof humanIntents.$inferSelect;

export const humanIntentMappings = pgTable("human_intent_mappings", {
  id: serial("id").primaryKey(),
  intentId: integer("intentId").notNull(),
  targetType: varchar("targetType", { length: 32 }).notNull(),
  selector: json("selector").notNull(),
  coverageStatus: varchar("coverageStatus", { length: 32 }).notNull().default("configured"),
  isRequired: boolean("isRequired").notNull().default(true),
  sortOrder: integer("sortOrder").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type HumanIntentMappingRow = typeof humanIntentMappings.$inferSelect;

// ─── Taxonomy User Recents ────────────────────────────────────────────────────
export const taxonomyUserRecents = pgTable("taxonomy_user_recents", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  categorySlug: varchar("categorySlug", { length: 128 }).notNull(),
  accessedAt: timestamp("accessedAt").defaultNow().notNull(),
});

export type TaxonomyUserRecent = typeof taxonomyUserRecents.$inferSelect;

// ─── Taxonomy User Pins ───────────────────────────────────────────────────────
export const taxonomyUserPins = pgTable("taxonomy_user_pins", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  categorySlug: varchar("categorySlug", { length: 128 }).notNull(),
  pinnedAt: timestamp("pinnedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TaxonomyUserPin = typeof taxonomyUserPins.$inferSelect;

// ═══════════════════════════════════════════════════════════════════════════════
// CKM FOUNDATION TABLES — Canonical Knowledge Model v1.0
// ═══════════════════════════════════════════════════════════════════════════════

// ─── CKM Jurisdictions ────────────────────────────────────────────────────────
export const ckmJurisdictions = pgTable("ckm_jurisdictions", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 16 }).notNull().unique(),
  name: text("name").notNull(),
  type: text("type").notNull().default("country"), // "country" | "state" | "county" | "municipality" | "district"
  parentCode: varchar("parentCode", { length: 16 }),
  currency: varchar("currency", { length: 8 }).notNull().default("KES"),
  languages: text("languages").notNull().default('["en"]'),
  timezone: varchar("timezone", { length: 64 }).notNull().default("Africa/Nairobi"),
  isPlatformActive: boolean("isPlatformActive").notNull().default(true),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMJurisdictionRow = typeof ckmJurisdictions.$inferSelect;

// ─── CKM Organisations ────────────────────────────────────────────────────────
export const ckmOrganisations = pgTable("ckm_organisations", {
  id: serial("id").primaryKey(),
  // Foundational Remediation Phase 5 / ADR-001: nullable bridge to the
  // canonical organizations table. Not populated by Phase 5 -- see
  // migration 0029 for the uniqueness constraint (at most one
  // ckm_organisations row per canonical organization).
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  acronym: varchar("acronym", { length: 32 }),
  orgType: text("orgType").notNull().default("government"), // "government" | "private" | "ngo" | ...
  description: text("description"),
  registrationNumber: varchar("registrationNumber", { length: 128 }),
  // Canonical Organization Taxonomy: points at the deepest classified node
  // in organizationSectorTaxonomy (ancestors derived by walking parentSlug
  // upward, not a fixed set of level-slot FKs). ckm_organisations had zero
  // taxonomy linkage before this.
  sectorTaxonomyId: integer("sectorTaxonomyId").references(() => organizationSectorTaxonomy.id, { onDelete: "set null" }),
  status: text("status").notNull().default("active"), // "active" | "suspended" | "dissolved"
  website: text("website"),
  logoUrl: text("logoUrl"),
  // DEPRECATED (Canonical Organization Architecture): confirmed zero rows
  // populated and zero read/write references anywhere in server/ or
  // client/ (also never had a real FK constraint, despite the name).
  // Superseded by organization_relationships. Column kept, not dropped
  // (never populated, so nothing to migrate) -- do not write to this
  // column in new code.
  parentOrganisationId: integer("parentOrganisationId"),
  verificationStatus: text("verificationStatus").notNull().default("unverified"), // "verified" | "unverified" | "stale" | "critical"
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMOrganisationRow = typeof ckmOrganisations.$inferSelect;
export type InsertCKMOrganisation = typeof ckmOrganisations.$inferInsert;

// ─── CKM Locations ────────────────────────────────────────────────────────────
export const ckmLocations = pgTable("ckm_locations", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  locationType: text("locationType").notNull().default("office"), // "office" | "hospital" | ...
  addressStreet: text("addressStreet"),
  addressCity: text("addressCity").notNull(),
  addressCounty: text("addressCounty"),
  addressCountry: varchar("addressCountry", { length: 64 }).notNull().default("Kenya"),
  lat: decimal("lat", { precision: 10, scale: 7 }),
  lng: decimal("lng", { precision: 10, scale: 7 }),
  administrativeArea: varchar("administrativeArea", { length: 128 }),
  openingHoursJson: json("openingHoursJson"),
  accessibilityJson: json("accessibilityJson"),
  operationalInsightsJson: json("operationalInsightsJson"),
  isEmergencyAccessible: boolean("isEmergencyAccessible").notNull().default(false),
  organisationId: integer("organisationId"),
  googleMapsUrl: text("googleMapsUrl"),
  offlineDirections: text("offlineDirections"),
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMLocationRow = typeof ckmLocations.$inferSelect;
export type InsertCKMLocation = typeof ckmLocations.$inferInsert;

// ─── CKM Contacts ─────────────────────────────────────────────────────────────
export const ckmContacts = pgTable("ckm_contacts", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  contactType: text("contactType").notNull().default("phone"), // "phone" | "whatsapp" | "sms" | "email" | "website" | "social"
  value: text("value").notNull(),
  label: text("label"),
  isTollFree: boolean("isTollFree").notNull().default(false),
  isEmergency: boolean("isEmergency").notNull().default(false),
  operatingHours: text("operatingHours"),
  responseStatus: text("responseStatus").notNull().default("live"), // "live" | "delayed" | "unavailable"
  isPreferred: boolean("isPreferred").notNull().default(false),
  lastConfirmedAt: timestamp("lastConfirmedAt"),
  verifiedBy: text("verifiedBy"),
  organisationId: integer("organisationId"),
  locationId: integer("locationId"),
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMContactRow = typeof ckmContacts.$inferSelect;
export type InsertCKMContact = typeof ckmContacts.$inferInsert;

// ─── CKM Laws ─────────────────────────────────────────────────────────────────
export const ckmLaws = pgTable("ckm_laws", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  title: text("title").notNull(),
  citation: varchar("citation", { length: 256 }).notNull(),
  lawType: text("lawType").notNull().default("act"), // "act" | "regulation" | "policy" | "constitution" | "treaty" | "bylaw"
  effectiveDate: date("effectiveDate"),
  status: text("status").notNull().default("active"), // "active" | "repealed" | "amended" | "superseded"
  summary: text("summary").notNull(),
  fullTextUrl: text("fullTextUrl"),
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMLawRow = typeof ckmLaws.$inferSelect;
export type InsertCKMLaw = typeof ckmLaws.$inferInsert;

// ─── CKM Workflows ────────────────────────────────────────────────────────────
export const ckmWorkflows = pgTable("ckm_workflows", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  title: text("title").notNull(),
  situation: text("situation").notNull(),
  purpose: text("purpose").notNull(),
  eligibility: text("eligibility"),
  estimatedDays: integer("estimatedDays"),
  expectedOutputs: json("expectedOutputs"),
  citizenRights: text("citizenRights"),
  citizenObligations: text("citizenObligations"),
  warnings: json("warnings"),
  dos: json("dos"),
  donts: json("donts"),
  completionCriteria: text("completionCriteria"),
  officialFeesJson: json("officialFeesJson"),
  riskIndicators: json("riskIndicators"),
  successIndicators: json("successIndicators"),
  faqs: json("faqs"),
  sourceReferences: json("sourceReferences"),
  offlineAvailable: boolean("offlineAvailable").notNull().default(false),
  trackingSupported: boolean("trackingSupported").notNull().default(true),
  notificationSupported: boolean("notificationSupported").notNull().default(true),
  taxonomyCategorySlug: varchar("taxonomyCategorySlug", { length: 128 }),
  domainTag: varchar("domainTag", { length: 64 }),
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMWorkflowRow = typeof ckmWorkflows.$inferSelect;
export type InsertCKMWorkflow = typeof ckmWorkflows.$inferInsert;

// ─── CKM Workflow Steps ───────────────────────────────────────────────────────
export const ckmWorkflowSteps = pgTable("ckm_workflow_steps", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflowId").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  stepOrder: integer("stepOrder").notNull().default(0),
  isMandatory: boolean("isMandatory").notNull().default(true),
  actionType: text("actionType").notNull().default("submit"), // "submit" | "pay" | "attend" | "wait" | "download" | "upload" | "call" | "online"
  timeEstimate: varchar("timeEstimate", { length: 128 }),
  institution: text("institution"),
  requiredDocumentsJson: json("requiredDocumentsJson"),
  feesJson: json("feesJson"),
  commonFailures: json("commonFailures"),
  officialUrl: text("officialUrl"),
  provenanceSource: text("provenanceSource"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMWorkflowStepRow = typeof ckmWorkflowSteps.$inferSelect;

// ─── CKM Services ─────────────────────────────────────────────────────────────
export const ckmServices = pgTable("ckm_services", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  description: text("description"),
  serviceType: text("serviceType").notNull().default("administrative"), // "administrative" | "healthcare" | "legal" | "financial" | "educational" | "utility"
  availability: text("availability").notNull().default("available"), // "available" | "suspended" | "seasonal"
  organisationId: integer("organisationId"),
  workflowId: integer("workflowId"),
  digitalChannelUrl: text("digitalChannelUrl"),
  isFullyDigital: boolean("isFullyDigital").notNull().default(false),
  baseFeeAmount: decimal("baseFeeAmount", { precision: 10, scale: 2 }).default("0.00"),
  feeCurrency: varchar("feeCurrency", { length: 3 }).default("KES"),
  estProcessingDays: integer("estProcessingDays").default(1),
  requiredDocuments: json("requiredDocuments").$type<string[]>(),
  commonPitfalls: json("commonPitfalls").$type<string[]>(),
  alternativeServiceIds: json("alternativeServiceIds").$type<string[]>(),
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMServiceRow = typeof ckmServices.$inferSelect;

// ─── Citizen Intelligence: Entity Performance Rankings ──────────────────────
export const ckmEntityPerformanceRankings = pgTable("ckm_entity_performance_rankings", {
  id: serial("id").primaryKey(),
  organisationId: integer("organisationId"),
  category: varchar("category", { length: 100 }).notNull(), // 'HOSPITAL' | 'UNIVERSITY' | 'BANK' | 'LAW_FIRM' | 'COUNTY_OFFICE'
  avgProcessingTimeHours: decimal("avgProcessingTimeHours", { precision: 8, scale: 2 }),
  satisfactionRate: decimal("satisfactionRate", { precision: 5, scale: 2 }),
  specializations: json("specializations").$type<string[]>(),
  speedRank: integer("speedRank"),
  trustRank: integer("trustRank"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type CKMEntityPerformanceRankingRow = typeof ckmEntityPerformanceRankings.$inferSelect;
export type InsertCKMEntityPerformanceRanking = typeof ckmEntityPerformanceRankings.$inferInsert;

// ─── CKM Life Events ──────────────────────────────────────────────────────────
export const ckmLifeEvents = pgTable("ckm_life_events", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  description: text("description"),
  urgency: text("urgency").notNull().default("anytime"), // "immediate" | "within_30_days" | "within_90_days" | "anytime"
  icon: varchar("icon", { length: 64 }),
  relatedWorkflowIds: json("relatedWorkflowIds"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMLifeEventRow = typeof ckmLifeEvents.$inferSelect;

// ─── CKM Knowledge Articles ───────────────────────────────────────────────────
export const ckmKnowledgeArticles = pgTable("ckm_knowledge_articles", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  body: text("body").notNull(),
  plainLanguageVersion: text("plainLanguageVersion"),
  faqs: json("faqs"),
  relatedLawIds: json("relatedLawIds"),
  relatedWorkflowIds: json("relatedWorkflowIds"),
  relatedOrganisationIds: json("relatedOrganisationIds"),
  mediaUrls: json("mediaUrls"),
  downloadUrls: json("downloadUrls"),
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMKnowledgeArticleRow = typeof ckmKnowledgeArticles.$inferSelect;

// ─── CKM Offline Packs ────────────────────────────────────────────────────────
export const ckmOfflinePacks = pgTable("ckm_offline_packs", {
  id: serial("id").primaryKey(),
  version: varchar("version", { length: 32 }).notNull(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  sizeKb: integer("sizeKb").notNull().default(0),
  includedWorkflowIds: json("includedWorkflowIds"),
  includedEmergencyIds: json("includedEmergencyIds"),
  includedContactIds: json("includedContactIds"),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMOfflinePackRow = typeof ckmOfflinePacks.$inferSelect;

// ─── CKM Administrative Areas ─────────────────────────────────────────────────
export const ckmAdministrativeAreas = pgTable("ckm_administrative_areas", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: varchar("name", { length: 255 }).notNull(),
  areaType: text("areaType").notNull().default("county"), // "country" | "county" | "district" | "ward" | "constituency" | "city" | "town"
  parentSlug: varchar("parentSlug", { length: 128 }),
  code: varchar("code", { length: 32 }),
  population: integer("population"),
  lat: decimal("lat", { precision: 10, scale: 7 }),
  lng: decimal("lng", { precision: 10, scale: 7 }),
  translations: json("translations"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMAdministrativeAreaRow = typeof ckmAdministrativeAreas.$inferSelect;

// ─── CKM Cases ────────────────────────────────────────────────────────────────
export const ckmCases = pgTable("ckm_cases", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  workflowId: integer("workflowId"),
  workflowSlug: varchar("workflowSlug", { length: 128 }),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  status: text("status").notNull().default("not_started"), // "not_started" | "in_progress" | "blocked" | "completed" | "abandoned"
  currentStepOrder: integer("currentStepOrder").notNull().default(0),
  blockReason: text("blockReason"),
  completedAt: timestamp("completedAt"),
  notes: text("notes"),
  evidenceJson: json("evidenceJson"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMCaseRow = typeof ckmCases.$inferSelect;

// ─── CKM Complaints ───────────────────────────────────────────────────────────
export const ckmComplaints = pgTable("ckm_complaints", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  organisationId: integer("organisationId"),
  workflowId: integer("workflowId"),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  subject: varchar("subject", { length: 512 }).notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("draft"), // "draft" | "submitted" | "under_review" | "resolved" | "dismissed"
  referenceNumber: varchar("referenceNumber", { length: 64 }),
  resolutionNotes: text("resolutionNotes"),
  resolvedAt: timestamp("resolvedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMComplaintRow = typeof ckmComplaints.$inferSelect;

// ─── CKM Appeals ─────────────────────────────────────────────────────────────
export const ckmAppeals = pgTable("ckm_appeals", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  complaintId: integer("complaintId"),
  caseId: integer("caseId"),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  groundsForAppeal: text("groundsForAppeal").notNull(),
  status: text("status").notNull().default("draft"), // "draft" | "filed" | "under_review" | "upheld" | "dismissed"
  filedAt: timestamp("filedAt"),
  decidedAt: timestamp("decidedAt"),
  decisionNotes: text("decisionNotes"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMAppealRow = typeof ckmAppeals.$inferSelect;

// ─── CKM Analytics Records (privacy-safe, no PII) ────────────────────────────
export const ckmAnalyticsRecords = pgTable("ckm_analytics_records", {
  id: serial("id").primaryKey(),
  eventType: text("eventType").notNull(), // "workflow_started" | "step_blocked" | "search_failed" | ...
  entityType: varchar("entityType", { length: 64 }),
  entityId: integer("entityId"),
  entitySlug: varchar("entitySlug", { length: 128 }),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  anonymisedRegion: varchar("anonymisedRegion", { length: 128 }),
  sessionId: varchar("sessionId", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type CKMAnalyticsRecordRow = typeof ckmAnalyticsRecords.$inferSelect;

// ─── CKM Verification Records ─────────────────────────────────────────────────
export const ckmVerificationRecords = pgTable("ckm_verification_records", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 128 }),
  status: text("status").notNull().default("pending"), // "pending" | "in_review" | "verified" | "rejected"
  verifiedBy: varchar("verifiedBy", { length: 255 }),
  notes: text("notes"),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
});
export type CKMVerificationRecordRow = typeof ckmVerificationRecords.$inferSelect;

// ─── CKM Notifications ────────────────────────────────────────────────────────
export const ckmNotifications = pgTable("ckm_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  notificationType: text("notificationType").notNull().default("alert"), // "reminder" | "alert" | "opportunity_match" | "system_update" | "blocked_case"
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body").notNull(),
  deliveryChannel: text("deliveryChannel").notNull().default("in_app"), // "in_app" | "sms" | "whatsapp" | "email"
  isRead: boolean("isRead").notNull().default(false),
  entityType: varchar("entityType", { length: 64 }),
  entityId: integer("entityId"),
  actionUrl: varchar("actionUrl", { length: 512 }),
  scheduledAt: timestamp("scheduledAt"),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type CKMNotificationRow = typeof ckmNotifications.$inferSelect;

// ─── Platform Notifications (Centralized Notification System) ───────────────
export const platformNotifications = pgTable("platform_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("userId").default(0).notNull(),
  category: varchar("category", { length: 32 }).default("general").notNull(), // "general" | "business"
  notificationType: varchar("notificationType", { length: 64 }).default("alert").notNull(), // "message" | "journey_update" | "request" | "alert" | "system" | "company_update" | "company_verification" | "business_approval" | "directory_change" | "business_event" | "business_announcement"
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  isArchived: boolean("isArchived").default(false).notNull(),
  entityType: varchar("entityType", { length: 64 }),
  entityId: varchar("entityId", { length: 128 }),
  actionUrl: varchar("actionUrl", { length: 512 }),
  priority: varchar("priority", { length: 32 }).default("normal").notNull(), // "low" | "normal" | "high" | "urgent"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type PlatformNotificationRow = typeof platformNotifications.$inferSelect;
export type InsertPlatformNotification = typeof platformNotifications.$inferInsert;

// ─── Business Announcements & Analytics ───────────────────────────────────────
export const businessAnnouncements = pgTable("business_announcements", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").default(1).notNull(),
  businessName: varchar("businessName", { length: 255 }).notNull(),
  businessLogoUrl: varchar("businessLogoUrl", { length: 512 }),
  isVerified: boolean("isVerified").default(true).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  category: varchar("category", { length: 64 }).default("Announcements").notNull(),
  summary: text("summary").notNull(),
  content: text("content").notNull(),
  imageUrl: varchar("imageUrl", { length: 512 }),
  // A short clip URL (hosted elsewhere -- same paste-a-URL convention as
  // logoUrl/imageUrl, no file-upload backend exists in this app) an
  // organization can attach to an announcement or advert for a richer,
  // higher-attention post than text + a static image alone.
  videoUrl: varchar("videoUrl", { length: 512 }),
  attachments: json("attachments"),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  contactPhone: varchar("contactPhone", { length: 64 }),
  // Reach/lifecycle fields (public announcement board + anti-bombardment
  // design): priority ranks the push tier (member/follower fan-out) and the
  // board's default sort -- it never gates who the board shows the
  // announcement to, only the order. expiresAt is when the organization's
  // own content is considered stale (default +21 days, overridable for a
  // dated event); archivedAt is a distinct, later point (set by the sweep
  // in server/routers/businesses.ts, grace period after expiresAt) when it
  // leaves the default board query. Never hard-deleted either way.
  priority: varchar("priority", { length: 32 }).default("normal").notNull(), // "low" | "normal" | "high" | "urgent"
  expiresAt: timestamp("expiresAt"),
  archivedAt: timestamp("archivedAt"),

  // Aggregated Analytics
  deliveryCount: integer("deliveryCount").default(0).notNull(),
  viewsCount: integer("viewsCount").default(0).notNull(),
  uniqueViewersCount: integer("uniqueViewersCount").default(0).notNull(),
  readCompletionCount: integer("readCompletionCount").default(0).notNull(),
  clickThroughCount: integer("clickThroughCount").default(0).notNull(),
  totalTimeSpentSeconds: integer("totalTimeSpentSeconds").default(0).notNull(),
  returningViewsCount: integer("returningViewsCount").default(0).notNull(),

  publishedAt: timestamp("publishedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type BusinessAnnouncementRow = typeof businessAnnouncements.$inferSelect;
export type InsertBusinessAnnouncement = typeof businessAnnouncements.$inferInsert;

// ─── Business Follows ──────────────────────────────────────────────────────
// Explicit opt-in subscription: the one real-reach push channel that scales
// independently of how many organizations exist, since fan-out size is
// bounded by how many users actually chose to follow, not by total org
// count or total citizen count. See notifications architecture notes in
// server/routers/businesses.ts (publishAnnouncement) for how this is used
// alongside organization membership and county-ranked public board reach.
export const businessFollows = pgTable("business_follows", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  businessProfileId: integer("businessProfileId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userBusinessUnique: unique("business_follows_user_business_unique").on(table.userId, table.businessProfileId),
}));
export type BusinessFollow = typeof businessFollows.$inferSelect;
export type InsertBusinessFollow = typeof businessFollows.$inferInsert;

export const organizationAnnouncementEvents = pgTable("organization_announcement_events", {
  id: serial("id").primaryKey(),
  announcementId: integer("announcementId").notNull(),
  businessProfileId: integer("businessProfileId"),
  eventType: varchar("eventType", { length: 32 }).notNull(),
  durationSeconds: integer("durationSeconds"),
  userId: integer("userId"),
  sessionToken: varchar("sessionToken", { length: 128 }),
  occurredAt: timestamp("occurredAt").defaultNow().notNull(),
});
export type OrganizationAnnouncementEvent = typeof organizationAnnouncementEvents.$inferSelect;
export type InsertOrganizationAnnouncementEvent = typeof organizationAnnouncementEvents.$inferInsert;

// ─── Founder Roadmap — Phase 1 ────────────────────────────────────────────────
export const founderWorkspaces = pgTable("founder_workspaces", {
  id: serial("id").primaryKey(),
  ownerId: integer("ownerId").notNull(), // FK → users.id
  slug: varchar("slug", { length: 128 }).notNull().unique(), // e.g. "building-haki-navigator"
  title: varchar("title", { length: 255 }).notNull(),
  subtitle: varchar("subtitle", { length: 512 }),
  templateId: varchar("templateId", { length: 64 }).default("haki-navigator-v1").notNull(),
  isArchived: boolean("isArchived").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type FounderWorkspace = typeof founderWorkspaces.$inferSelect;
export type InsertFounderWorkspace = typeof founderWorkspaces.$inferInsert;

export const workspaceMembers = pgTable("workspace_members", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspaceId").notNull(), // FK → founder_workspaces.id
  userId: integer("userId").notNull(),           // FK → users.id
  role: text("role").notNull().default("collaborator"), // "owner" | "collaborator" | "advisor" | "reviewer"
  invitedBy: integer("invitedBy"),               // FK → users.id
  acceptedAt: timestamp("acceptedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;

export const roadmapStages = pgTable("roadmap_stages", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspaceId").notNull(), // FK → founder_workspaces.id
  stageNumber: integer("stageNumber").notNull(), // 1–8
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  objective: text("objective"),
  estimatedTimelineLabel: varchar("estimatedTimelineLabel", { length: 128 }).default("Planning estimate: to verify"),
  costStatusLabel: varchar("costStatusLabel", { length: 128 }).default("KSh — to verify"),
  status: text("status").notNull().default("not_started"), // "not_started" | "in_progress" | "awaiting_evidence" | "review_needed" | "completed"
  unlockedAt: timestamp("unlockedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type RoadmapStage = typeof roadmapStages.$inferSelect;
export type InsertRoadmapStage = typeof roadmapStages.$inferInsert;

export const roadmapTasks = pgTable("roadmap_tasks", {
  id: serial("id").primaryKey(),
  stageId: integer("stageId").notNull(), // FK → roadmap_stages.id
  workspaceId: integer("workspaceId").notNull(),
  taskOrder: integer("taskOrder").notNull().default(0),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  evidencePrompt: text("evidencePrompt"),
  isRequired: boolean("isRequired").default(true).notNull(),
  status: text("status").notNull().default("not_started"), // "not_started" | "in_progress" | "awaiting_evidence" | "completed" | "skipped"
  completedAt: timestamp("completedAt"),
  completedBy: integer("completedBy"), // FK → users.id
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type RoadmapTask = typeof roadmapTasks.$inferSelect;
export type InsertRoadmapTask = typeof roadmapTasks.$inferInsert;

export const taskEvidence = pgTable("task_evidence", {
  id: serial("id").primaryKey(),
  taskId: integer("taskId").notNull(),       // FK → roadmap_tasks.id
  workspaceId: integer("workspaceId").notNull(),
  uploadedBy: integer("uploadedBy").notNull(), // FK → users.id
  evidenceType: text("evidenceType").notNull().default("note"), // "document" | "note" | "link" | "decision_log" | "external_ref"
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"),
  storageKey: varchar("storageKey", { length: 512 }),
  mimeType: varchar("mimeType", { length: 128 }),
  isConfidential: boolean("isConfidential").default(true).notNull(),
  isSuperseded: boolean("isSuperseded").default(false).notNull(),
  supersededBy: integer("supersededBy"), // FK → task_evidence.id
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type TaskEvidence = typeof taskEvidence.$inferSelect;
export type InsertTaskEvidence = typeof taskEvidence.$inferInsert;

export const stageGates = pgTable("stage_gates", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspaceId").notNull(),
  fromStageNumber: integer("fromStageNumber").notNull(),
  toStageNumber: integer("toStageNumber").notNull(),
  gateType: text("gateType").notNull().default("all_required_tasks"), // "all_required_tasks" | "evidence_attached" | "manual_review" | "self_confirm"
  isSatisfied: boolean("isSatisfied").default(false).notNull(),
  satisfiedAt: timestamp("satisfiedAt"),
  satisfiedBy: integer("satisfiedBy"), // FK → users.id
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type StageGate = typeof stageGates.$inferSelect;

export const workspaceAuditEvents = pgTable("workspace_audit_events", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspaceId").notNull(),
  actorId: integer("actorId").notNull(), // FK → users.id
  eventType: varchar("eventType", { length: 64 }).notNull(),
  entityType: varchar("entityType", { length: 64 }),
  entityId: integer("entityId"),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type WorkspaceAuditEvent = typeof workspaceAuditEvents.$inferSelect;

// ─── Trusted Notice Board ──────────────────────────────────────────────────────
export const noticeSources = pgTable("notice_sources", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  shortName: varchar("shortName", { length: 64 }),
  authorityType: text("authorityType").notNull().default("government"), // "government" | "regulatory" | "judicial" | "county" | "other"
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  logoUrl: varchar("logoUrl", { length: 512 }),
  isVerified: boolean("isVerified").notNull().default(false),
  verifiedAt: timestamp("verifiedAt"),
  verifiedBy: integer("verifiedBy"), // FK users.id
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const notices = pgTable("notices", {
  id: serial("id").primaryKey(),
  sourceId: integer("sourceId").notNull(), // FK notice_sources.id
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  category: text("category").notNull().default("other"), // "levy" | "regulation" | "gazette" | "tender" | "policy" | "court_order" | "county" | "other"
  headline: text("headline").notNull(),
  plainLanguageSummary: text("plainLanguageSummary"),
  bodyHtml: text("bodyHtml"),
  originalUrl: varchar("originalUrl", { length: 512 }),
  publicationDate: date("publicationDate"),
  effectiveDate: date("effectiveDate"),
  deadlineDate: date("deadlineDate"),
  affectedGroups: text("affectedGroups"),
  whatChanged: text("whatChanged"),
  previousPosition: text("previousPosition"),
  whatToDoNext: text("whatToDoNext"),
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  reviewedBy: integer("reviewedBy"), // FK users.id
  reviewedAt: timestamp("reviewedAt"),
  supersededById: integer("supersededById"), // FK notices.id (self-ref)
  isPublished: boolean("isPublished").notNull().default(false),
  publishedAt: timestamp("publishedAt"),
  // boardCategory/boardStatus/county were added here by an earlier session
  // purely to make a local PGlite test pass ("Seeded missing PGlite test
  // schema columns... allowing Phase 5 dispatch and audit tests to pass" --
  // git history), with no corresponding production migration ever written.
  // Production never had them, and the application never reads or writes
  // them as stored columns anyway: server/routers/notices.ts computes both
  // boardCategory and boardStatus fresh on every read via
  // withNoticeBoardMeta/classifyNoticeBoardCategory/getNoticeBoardStatus,
  // and county is not referenced anywhere. Removed rather than migrated
  // into production, since keeping them would mean two real-looking but
  // permanently-null, never-populated columns for data the app already
  // computes correctly elsewhere.
  // archivedAt is different from the above: it IS a genuine stored decision
  // (never purely derivable from deadlineDate alone, since an admin can
  // force-archive or un-archive early), set either by an admin override or
  // by the time-based sweep in server/routers/notices.ts. A notice is never
  // hard-deleted -- archiving only removes it from the default board query,
  // it stays fetchable with includeArchived:true.
  archivedAt: timestamp("archivedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const noticeTranslations = pgTable("notice_translations", {
  id: serial("id").primaryKey(),
  noticeId: integer("noticeId").notNull(),
  locale: varchar("locale", { length: 10 }).notNull(),
  title: varchar("title", { length: 512 }),
  headline: text("headline"),
  plainLanguageSummary: text("plainLanguageSummary"),
  bodyHtml: text("bodyHtml"),
  whatChanged: text("whatChanged"),
  whatToDoNext: text("whatToDoNext"),
  translationStatus: text("translationStatus").notNull().default("draft"),
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  verifiedBy: integer("verifiedBy"),
  verifiedAt: timestamp("verifiedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
}, (table) => ({
  noticeLocaleUnique: unique("notice_translations_notice_locale_unique").on(table.noticeId, table.locale),
}));

export type NoticeTranslation = typeof noticeTranslations.$inferSelect;
export type InsertNoticeTranslation = typeof noticeTranslations.$inferInsert;

export const noticeVersions = pgTable("notice_versions", {
  id: serial("id").primaryKey(),
  noticeId: integer("noticeId").notNull(), // FK notices.id
  versionNumber: integer("versionNumber").notNull().default(1),
  changeDescription: text("changeDescription"),
  snapshotJson: json("snapshotJson"),
  createdBy: integer("createdBy"), // FK users.id
  createdAt: timestamp("createdAt").defaultNow(),
});

export const noticeTags = pgTable("notice_tags", {
  id: serial("id").primaryKey(),
  noticeId: integer("noticeId").notNull(),
  tag: varchar("tag", { length: 128 }).notNull(),
});

export const noticeReads = pgTable("notice_reads", {
  id: serial("id").primaryKey(),
  noticeId: integer("noticeId").notNull(),
  userId: integer("userId").notNull(),
  readAt: timestamp("readAt").defaultNow(),
});

export const noticeSaves = pgTable("notice_saves", {
  id: serial("id").primaryKey(),
  noticeId: integer("noticeId").notNull(),
  userId: integer("userId").notNull(),
  savedAt: timestamp("savedAt").defaultNow(),
});

export const noticeReviewEvents = pgTable("notice_review_events", {
  id: serial("id").primaryKey(),
  noticeId: integer("noticeId").notNull(),
  reviewerId: integer("reviewerId").notNull(),
  action: text("action").notNull(), // "submitted" | "approved" | "rejected" | "correction_requested" | "superseded" | "retracted"
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type NoticeSource = typeof noticeSources.$inferSelect;
export type Notice = typeof notices.$inferSelect;
export type NoticeRead = typeof noticeReads.$inferSelect;
export type NoticeSave = typeof noticeSaves.$inferSelect;

// ─── Civic Polls & Surveys ─────────────────────────────────────────────────────
export const civicPolls = pgTable("civic_polls", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  title: varchar("title", { length: 512 }).notNull(),
  organizationName: varchar("organizationName", { length: 255 }).notNull(),
  organizationType: varchar("organizationType", { length: 64 }).notNull().default("other"),
  isIssuerVerified: boolean("isIssuerVerified").notNull().default(false),
  logoUrl: varchar("logoUrl", { length: 512 }),
  whyItMatters: text("whyItMatters").notNull(),
  essentialBackground: text("essentialBackground").notNull(),
  policyComparison: json("policyComparison"),
  estimatedTimeSeconds: integer("estimatedTimeSeconds").notNull().default(30),
  closingDate: timestamp("closingDate"),
  timezone: varchar("timezone", { length: 64 }).notNull().default("Africa/Nairobi"),
  totalResponses: integer("totalResponses").notNull().default(0),
  category: varchar("category", { length: 128 }).notNull(),
  jurisdiction: varchar("jurisdiction", { length: 64 }).notNull().default("national"),
  county: varchar("county", { length: 128 }),
  pollType: varchar("pollType", { length: 64 }).notNull().default("single_choice"),
  question: text("question").notNull(),
  optionsJson: json("optionsJson"),
  scenariosJson: json("scenariosJson"),
  budgetCategoriesJson: json("budgetCategoriesJson"),
  influenceReasonsJson: json("influenceReasonsJson"),
  relatedConsultationSlug: varchar("relatedConsultationSlug", { length: 512 }),
  relatedJourneySlug: varchar("relatedJourneySlug", { length: 512 }),
  relatedLawUrl: varchar("relatedLawUrl", { length: 512 }),
  status: varchar("status", { length: 32 }).notNull().default("active"),
  isDemo: boolean("isDemo").notNull().default(false),
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  // CIPE Immutable Voting & Research Workspace (migration 0075): the
  // canonical organization that owns/runs this research project. Nullable
  // for pre-existing HAKI first-party polls that predate this column and
  // were never assigned to an external research organization's workspace.
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  publishedAt: timestamp("publishedAt"),
  publishedByUserId: integer("publishedByUserId").references(() => users.id, { onDelete: "set null" }),
  // "public" | "organization_only" | "restricted" -- governs the PUBLISHED
  // AGGREGATE only. Raw civic_poll_responses rows are never exposed by any
  // visibility setting; that separation is enforced entirely at the API
  // layer regardless of this field.
  resultsVisibility: varchar("resultsVisibility", { length: 24 }).notNull().default("public"),
  // CIPE Research Projects (migration 0076): groups several related polls
  // under one national-issue research project (e.g. "Cost of Living"
  // grouping 7 sub-question polls). Nullable -- a poll can still stand
  // alone outside any project, exactly as every poll did before this.
  researchProjectId: integer("researchProjectId").references((): AnyPgColumn => civicResearchProjects.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const civicPollResponses = pgTable("civic_poll_responses", {
  id: serial("id").primaryKey(),
  pollId: integer("pollId").notNull().references(() => civicPolls.id),
  respondentId: integer("respondentId"),
  sessionToken: varchar("sessionToken", { length: 128 }),
  voteId: varchar("voteId", { length: 128 }).notNull(),
  selectedReasonsJson: json("selectedReasonsJson"),
  comment: text("comment"),
  county: varchar("county", { length: 128 }),
  enableNotifications: boolean("enableNotifications").notNull().default(false),
  consentGiven: boolean("consentGiven").notNull().default(false),
  isAnonymous: boolean("isAnonymous").notNull().default(true),
  verificationId: integer("verificationId"),
  identityHash: varchar("identityHash", { length: 128 }),
  ipHash: varchar("ipHash", { length: 64 }),
  submittedAt: timestamp("submittedAt").defaultNow().notNull(),
  // CIPE Immutable Voting (migration 0075): computed BY POSTGRES ITSELF in
  // a BEFORE INSERT trigger (never trusted from the application) over the
  // fields that define what was submitted -- a later direct-storage tamper
  // becomes detectable by recomputing and comparing. Never written to from
  // application code; always overwritten by the trigger regardless of what
  // (if anything) is supplied on insert.
  integrityHash: varchar("integrityHash", { length: 64 }),
  submissionChannel: varchar("submissionChannel", { length: 32 }).notNull().default("web"),
  // CIPE launch-readiness (migration 0076): distinguishes real citizen
  // votes from system-generated pre-launch interface-testing data (never
  // presented as real public responses). Both are equally permanent and
  // immutable -- this only changes labelling/aggregation, never mutability.
  isSeedData: boolean("isSeedData").notNull().default(false),
});

export const civicPollReceipts = pgTable("civic_poll_receipts", {
  id: serial("id").primaryKey(),
  responseId: integer("responseId").notNull().unique().references(() => civicPollResponses.id),
  receiptCode: varchar("receiptCode", { length: 64 }).notNull().unique(),
  issuedAt: timestamp("issuedAt").defaultNow().notNull(),
});

export const civicPollAggregates = pgTable("civic_poll_aggregates", {
  id: serial("id").primaryKey(),
  pollId: integer("pollId").notNull().references(() => civicPolls.id),
  totalResponses: integer("totalResponses").notNull().default(0),
  distributionJson: json("distributionJson").notNull(),
  topDriversJson: json("topDriversJson").notNull(),
  regionalBreakdownJson: json("regionalBreakdownJson").notNull(),
  aiThemesJson: json("aiThemesJson"),
  minimumAggregationThreshold: integer("minimumAggregationThreshold").notNull().default(10),
  methodologyNotes: text("methodologyNotes"),
  isPublished: boolean("isPublished").notNull().default(false),
  publishedAt: timestamp("publishedAt"),
  publishedBy: integer("publishedBy"),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const civicPollNotificationSubscriptions = pgTable("civic_poll_notification_subscriptions", {
  id: serial("id").primaryKey(),
  pollId: integer("pollId").notNull(),
  userId: integer("userId"),
  sessionToken: varchar("sessionToken", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// CIPE Immutable Voting (migration 0075): correction/versioning log for
// RESEARCH PROJECT CONFIGURATION (title/question/options/methodology) --
// never for submitted votes, which have no correction path at all (they are
// permanent). "If a correction is required, create a new correction/version
// event while preserving the original" -- this table IS that mechanism for
// poll metadata; civic_poll_responses itself is never touched.
export const civicPollCorrections = pgTable("civic_poll_corrections", {
  id: serial("id").primaryKey(),
  pollId: integer("pollId").notNull().references(() => civicPolls.id),
  correctedByUserId: integer("correctedByUserId").references(() => users.id, { onDelete: "set null" }),
  correctionType: varchar("correctionType", { length: 64 }).notNull(),
  fieldName: varchar("fieldName", { length: 128 }),
  previousValueJson: json("previousValueJson"),
  newValueJson: json("newValueJson"),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// CIPE Immutable Voting (migration 0075): full lifecycle audit trail --
// created/configured/published/closed/aggregate_published events written by
// the application (rich, actor-attributed context) PLUS raw_row_update_
// detected events written automatically by a DB trigger on civic_polls
// regardless of what path performed the update (defense in depth against
// an edit that bypasses the application layer entirely). Append-only --
// see migration 0075 for the DB trigger enforcing that.
export const civicPollAuditEvents = pgTable("civic_poll_audit_events", {
  id: serial("id").primaryKey(),
  pollId: integer("pollId").notNull().references(() => civicPolls.id),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  actorRole: varchar("actorRole", { length: 32 }),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// CIPE Research Projects (migration 0076): the "Research Project" layer
// between an organization's workspace and its individual polls --
// Organization -> Research Workspace -> Research Project -> Poll/Survey
// (civicPolls, unchanged) -> Questions/Answer Options (civicPolls.question/
// optionsJson, unchanged). Groups related polls under one national issue
// (e.g. "Cost of Living" grouping 7 sub-question polls) and carries the
// real research metadata (methodology/fieldwork dates/sample/coverage/
// provenance/publication status) the launch-seeding mandate requires.
export const civicResearchProjects = pgTable("civic_research_projects", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id),
  title: varchar("title", { length: 512 }).notNull(),
  topicSlug: varchar("topicSlug", { length: 64 }).notNull(),
  description: text("description"),
  sourceReference: text("sourceReference"),
  methodology: text("methodology"),
  fieldworkStartDate: timestamp("fieldworkStartDate"),
  fieldworkEndDate: timestamp("fieldworkEndDate"),
  sampleSize: integer("sampleSize"),
  sampleDescription: text("sampleDescription"),
  geographicCoverage: varchar("geographicCoverage", { length: 255 }),
  targetPopulation: text("targetPopulation"),
  // "historical_published_research" | "organization_research" |
  // "haki_cipe_launch_research"
  provenanceType: varchar("provenanceType", { length: 40 }).notNull().default("haki_cipe_launch_research"),
  publicationStatus: varchar("publicationStatus", { length: 24 }).notNull().default("draft"),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// Append-only ownership-transfer log (migration 0076): a "formal takeover"
// moves a project (and every one of its polls) to a new owning
// organization while every historical response/aggregate/correction/audit
// row is left completely untouched. This table itself is immutable for
// the same constitutional reason as every other CIPE provenance record.
export const civicResearchProjectTransfers = pgTable("civic_research_project_transfers", {
  id: serial("id").primaryKey(),
  researchProjectId: integer("researchProjectId").notNull().references(() => civicResearchProjects.id),
  fromOrganizationId: integer("fromOrganizationId").references(() => organizations.id),
  toOrganizationId: integer("toOrganizationId").notNull().references(() => organizations.id),
  transferredByUserId: integer("transferredByUserId").references(() => users.id, { onDelete: "set null" }),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// Project-level audit trail (migration 0077) -- mirrors civicPollAuditEvents'
// shape/purpose, scoped to the research-project level (created/published/
// ownership-transfer-initiated events). Append-only for the same
// constitutional reason as every other CIPE provenance table.
export const civicResearchProjectAuditEvents = pgTable("civic_research_project_audit_events", {
  id: serial("id").primaryKey(),
  researchProjectId: integer("researchProjectId").notNull().references(() => civicResearchProjects.id),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  actorRole: varchar("actorRole", { length: 32 }),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// Multi-channel submission (migration 0077): a USSD dial session is
// ephemeral navigation state across several stateless HTTP round-trips
// from the telco gateway -- NOT a research record, deliberately not
// immutable. Web, USSD, and any future channel (WhatsApp/SMS/IVR) all
// write into the exact same civicPollResponses table via the exact same
// polls.submitResponse logic -- see server/_core/ussdGateway.ts.
export const ussdSessions = pgTable("ussd_sessions", {
  id: serial("id").primaryKey(),
  sessionId: varchar("sessionId", { length: 128 }).notNull().unique(),
  phoneNumber: varchar("phoneNumber", { length: 32 }).notNull(),
  currentStep: varchar("currentStep", { length: 32 }).notNull().default("topic_menu"), // topic_menu|poll_menu|answering|done
  selectedProjectId: integer("selectedProjectId").references(() => civicResearchProjects.id),
  selectedPollId: integer("selectedPollId").references(() => civicPolls.id),
  currentPollIndex: integer("currentPollIndex").notNull().default(0),
  stateJson: json("stateJson"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type CivicResearchProject = typeof civicResearchProjects.$inferSelect;
export type CivicResearchProjectTransfer = typeof civicResearchProjectTransfers.$inferSelect;
export type CivicResearchProjectAuditEvent = typeof civicResearchProjectAuditEvents.$inferSelect;
export type UssdSession = typeof ussdSessions.$inferSelect;

// CIPE Six-Domain Architecture (migration 0078): a thin, denormalized
// READ-SIDE pointer for cross-domain discovery/search/homepage ribbons --
// never a source of truth. Each domain (poll/survey/consultation/hearing/
// petition/research) keeps its own real tables for actual participation
// data; this table only ever carries enough to list/filter/route to that
// real thing. Replaces client/src/components/HomeCipePanel.tsx's
// classifyConsultation(), which faked domain classification by string-
// matching a category/title -- see PROJECT_STATE.md for the full design.
export const civicEngagementIndex = pgTable("civic_engagement_index", {
  id: serial("id").primaryKey(),
  domainType: varchar("domainType", { length: 24 }).notNull(), // "poll" | "survey" | "consultation" | "hearing" | "petition" | "research"
  domainEntityId: integer("domainEntityId").notNull(),
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  status: varchar("status", { length: 32 }).notNull(),
  county: varchar("county", { length: 128 }),
  jurisdiction: varchar("jurisdiction", { length: 64 }),
  category: varchar("category", { length: 128 }),
  participationClosesAt: timestamp("participationClosesAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CivicEngagementIndexRow = typeof civicEngagementIndex.$inferSelect;

export type CivicPoll = typeof civicPolls.$inferSelect;
export type CivicPollResponse = typeof civicPollResponses.$inferSelect;
export type CivicPollReceipt = typeof civicPollReceipts.$inferSelect;
export type CivicPollAggregate = typeof civicPollAggregates.$inferSelect;
export type CivicPollNotificationSubscription = typeof civicPollNotificationSubscriptions.$inferSelect;
export type CivicPollCorrection = typeof civicPollCorrections.$inferSelect;
export type CivicPollAuditEvent = typeof civicPollAuditEvents.$inferSelect;

// ─── Community Pulse & Participation ──────────────────────────────────────────
export const consultations = pgTable("consultations", {
  id: serial("id").primaryKey(),
  creatorId: integer("creatorId").notNull(),
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  description: text("description"),
  mode: text("mode").notNull().default("community_pulse"), // "community_pulse" | "official_consultation"
  isDemo: boolean("isDemo").notNull().default(false),
  status: text("status").notNull().default("draft"), // "draft" | "open" | "closed" | "archived"
  collectionWindowStart: timestamp("collectionWindowStart"),
  collectionWindowEnd: timestamp("collectionWindowEnd"),
  minimumAggregationThreshold: integer("minimumAggregationThreshold").notNull().default(10),
  isAnonymousAllowed: boolean("isAnonymousAllowed").notNull().default(true),
  privacyNoticeText: text("privacyNoticeText"),
  methodologyNotes: text("methodologyNotes"),
  verifiedIssuerId: integer("verifiedIssuerId"),
  verifiedIssuerName: varchar("verifiedIssuerName", { length: 255 }),
  mandateSource: varchar("mandateSource", { length: 512 }),
  officialMandateUrl: varchar("officialMandateUrl", { length: 512 }),
  officialDeadlineTimezone: varchar("officialDeadlineTimezone", { length: 64 }),
  accessibilityPlan: text("accessibilityPlan"),
  offlineEntryAllowed: boolean("offlineEntryAllowed").notNull().default(false),
  governanceApprovalRef: varchar("governanceApprovalRef", { length: 255 }),
  dataGovernanceApprovedAt: timestamp("dataGovernanceApprovedAt"),
  dataGovernanceApprovedBy: integer("dataGovernanceApprovedBy"),
  category: varchar("category", { length: 128 }),
  jurisdiction: varchar("jurisdiction", { length: 128 }),
  memorandaCount: integer("memorandaCount").default(0).notNull(),
  // Real per-consultation content for the "Issue & Knowledge" tab. Before
  // this, cipe.ts's enrichConsultationFromDbRecord() returned 5 hardcoded
  // literal strings/arrays for EVERY consultation regardless of content --
  // nullable here, honest "not yet provided" states shown when unset,
  // never a fabricated default.
  currentPosition: text("currentPosition"),
  proposedChanges: text("proposedChanges"),
  whoIsAffected: text("whoIsAffected"),
  benefits: json("benefits").$type<string[]>(),
  potentialConcerns: json("potentialConcerns").$type<string[]>(),
  // CIPE Six-Domain Architecture (migration 0079): nullable because the 6
  // real consultations that pre-date this column have a free-typed
  // verifiedIssuerId, not a verified organizations.id -- left NULL rather
  // than guessed. New consultations should supply a real organizationId.
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const consultationAuditEvents = pgTable("consultation_audit_events", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  actorId: integer("actorId").notNull(),
  eventType: varchar("eventType", { length: 128 }).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow(),
});

// CIPE Six-Domain Architecture (migration 0079): correction/versioning log
// for CONSULTATION configuration changes only, never for submitted
// memoranda/responses -- same scope discipline as civicPollCorrections.
export const consultationCorrections = pgTable("consultation_corrections", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull().references(() => consultations.id),
  correctedByUserId: integer("correctedByUserId").references(() => users.id, { onDelete: "set null" }),
  correctionType: varchar("correctionType", { length: 64 }).notNull(),
  fieldName: varchar("fieldName", { length: 128 }),
  previousValueJson: json("previousValueJson"),
  newValueJson: json("newValueJson"),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type ConsultationCorrection = typeof consultationCorrections.$inferSelect;

export const offlineResponseRecords = pgTable("offline_response_records", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  enteredByUserId: integer("enteredByUserId").notNull(),
  respondentReference: varchar("respondentReference", { length: 128 }),
  provenanceNote: text("provenanceNote"),
  submittedAt: timestamp("submittedAt").defaultNow(),
});

export const consultationQuestions = pgTable("consultation_questions", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  questionNumber: integer("questionNumber").notNull(),
  questionText: text("questionText").notNull(),
  questionType: text("questionType").notNull().default("text"), // "text" | "single_choice" | "multiple_choice" | "rating_1_5" | "yes_no"
  optionsJson: json("optionsJson"),
  isRequired: boolean("isRequired").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const participationResponses = pgTable("participation_responses", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  respondentId: integer("respondentId"),
  sessionToken: varchar("sessionToken", { length: 128 }),
  isAnonymous: boolean("isAnonymous").notNull().default(false),
  submittedAt: timestamp("submittedAt").defaultNow(),
  ipHash: varchar("ipHash", { length: 64 }),
  consentGiven: boolean("consentGiven").notNull().default(false),
  verificationId: integer("verificationId"),
  identityHash: varchar("identityHash", { length: 128 }),
  isIdentityVerified: boolean("isIdentityVerified").notNull().default(false),
  // CIPE Six-Domain Architecture (migration 0079): computed by a Postgres
  // BEFORE INSERT trigger, never trusted from the application -- same
  // pattern as civicPollResponses.integrityHash.
  integrityHash: varchar("integrityHash", { length: 64 }),
  submissionChannel: varchar("submissionChannel", { length: 32 }).notNull().default("web"),
});

export const responseAnswers = pgTable("response_answers", {
  id: serial("id").primaryKey(),
  responseId: integer("responseId").notNull(),
  questionId: integer("questionId").notNull(),
  answerText: text("answerText"),
  answerChoicesJson: json("answerChoicesJson"),
});

export const responseReceipts = pgTable("response_receipts", {
  id: serial("id").primaryKey(),
  responseId: integer("responseId").notNull().unique(),
  receiptCode: varchar("receiptCode", { length: 64 }).notNull().unique(),
  issuedAt: timestamp("issuedAt").defaultNow(),
});

export const moderationReports = pgTable("moderation_reports", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  reportedBy: integer("reportedBy"),
  reportType: text("reportType").notNull().default("other"), // "spam" | "abusive" | "misinformation" | "other"
  description: text("description"),
  status: text("status").notNull().default("open"), // "open" | "reviewed" | "dismissed" | "actioned"
  reviewedBy: integer("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const aggregatePublications = pgTable("aggregate_publications", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  publishedAt: timestamp("publishedAt").defaultNow(),
  aggregateJson: json("aggregateJson").notNull(),
  responseCount: integer("responseCount").notNull(),
  methodologyNotes: text("methodologyNotes"),
  publishedBy: integer("publishedBy"),
});

export type Consultation = typeof consultations.$inferSelect;
export type ConsultationQuestion = typeof consultationQuestions.$inferSelect;
export type ParticipationResponse = typeof participationResponses.$inferSelect;

// ─── CIPE Six-Domain Architecture: SURVEY (migration 0080) ────────────────────
// A multi-question, single-submission instrument -- one civic_survey_responses
// row is one respondent's full submission covering every question
// (civic_survey_answers, one row per question answered). This is the shape
// POLL structurally cannot produce (a poll is always a single question),
// and the reason SURVEY is a genuinely distinct domain, not a POLL reskin.
export const civicSurveys = pgTable("civic_surveys", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  description: text("description"),
  category: varchar("category", { length: 128 }),
  jurisdiction: varchar("jurisdiction", { length: 64 }),
  county: varchar("county", { length: 128 }),
  whyItMatters: text("whyItMatters"),
  essentialBackground: text("essentialBackground"),
  status: varchar("status", { length: 32 }).notNull().default("draft"), // draft | open | closed | archived
  resultsVisibility: varchar("resultsVisibility", { length: 24 }).notNull().default("public"),
  researchProjectId: integer("researchProjectId").references(() => civicResearchProjects.id),
  isDemo: boolean("isDemo").notNull().default(false),
  publishedAt: timestamp("publishedAt"),
  publishedByUserId: integer("publishedByUserId").references(() => users.id, { onDelete: "set null" }),
  totalResponses: integer("totalResponses").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const civicSurveyQuestions = pgTable("civic_survey_questions", {
  id: serial("id").primaryKey(),
  surveyId: integer("surveyId").notNull().references(() => civicSurveys.id),
  questionNumber: integer("questionNumber").notNull(),
  questionText: text("questionText").notNull(),
  questionType: varchar("questionType", { length: 32 }).notNull().default("text"), // text | single_choice | multiple_choice | rating_1_5 | yes_no
  optionsJson: json("optionsJson"),
  isRequired: boolean("isRequired").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const civicSurveyResponses = pgTable("civic_survey_responses", {
  id: serial("id").primaryKey(),
  surveyId: integer("surveyId").notNull().references(() => civicSurveys.id),
  respondentId: integer("respondentId").references(() => users.id, { onDelete: "set null" }),
  sessionToken: varchar("sessionToken", { length: 128 }),
  county: varchar("county", { length: 128 }),
  isAnonymous: boolean("isAnonymous").notNull().default(true),
  consentGiven: boolean("consentGiven").notNull().default(false),
  identityHash: varchar("identityHash", { length: 128 }),
  isIdentityVerified: boolean("isIdentityVerified").notNull().default(false),
  integrityHash: varchar("integrityHash", { length: 64 }),
  submissionChannel: varchar("submissionChannel", { length: 32 }).notNull().default("web"),
  isSeedData: boolean("isSeedData").notNull().default(false),
  submittedAt: timestamp("submittedAt").defaultNow().notNull(),
});

export const civicSurveyAnswers = pgTable("civic_survey_answers", {
  id: serial("id").primaryKey(),
  responseId: integer("responseId").notNull().references(() => civicSurveyResponses.id),
  questionId: integer("questionId").notNull().references(() => civicSurveyQuestions.id),
  answerText: text("answerText"),
  answerChoicesJson: json("answerChoicesJson"),
});

export const civicSurveyReceipts = pgTable("civic_survey_receipts", {
  id: serial("id").primaryKey(),
  responseId: integer("responseId").notNull().unique().references(() => civicSurveyResponses.id),
  receiptCode: varchar("receiptCode", { length: 64 }).notNull().unique(),
  issuedAt: timestamp("issuedAt").defaultNow().notNull(),
});

// Append-only. Carries a per-QUESTION distribution array plus an optional
// cross-tabulation across a respondent's full answer set.
export const civicSurveyAggregates = pgTable("civic_survey_aggregates", {
  id: serial("id").primaryKey(),
  surveyId: integer("surveyId").notNull().references(() => civicSurveys.id),
  totalResponses: integer("totalResponses").notNull(),
  perQuestionJson: json("perQuestionJson").notNull(),
  crossTabJson: json("crossTabJson"),
  methodologyNotes: text("methodologyNotes"),
  isPublished: boolean("isPublished").notNull().default(true),
  publishedAt: timestamp("publishedAt").defaultNow().notNull(),
  publishedBy: integer("publishedBy").references(() => users.id, { onDelete: "set null" }),
});

export const civicSurveyCorrections = pgTable("civic_survey_corrections", {
  id: serial("id").primaryKey(),
  surveyId: integer("surveyId").notNull().references(() => civicSurveys.id),
  correctedByUserId: integer("correctedByUserId").references(() => users.id, { onDelete: "set null" }),
  correctionType: varchar("correctionType", { length: 64 }).notNull(),
  fieldName: varchar("fieldName", { length: 128 }),
  previousValueJson: json("previousValueJson"),
  newValueJson: json("newValueJson"),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const civicSurveyAuditEvents = pgTable("civic_survey_audit_events", {
  id: serial("id").primaryKey(),
  surveyId: integer("surveyId").notNull().references(() => civicSurveys.id),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  actorRole: varchar("actorRole", { length: 32 }),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CivicSurvey = typeof civicSurveys.$inferSelect;
export type CivicSurveyQuestion = typeof civicSurveyQuestions.$inferSelect;
export type CivicSurveyResponse = typeof civicSurveyResponses.$inferSelect;
export type CivicSurveyAnswer = typeof civicSurveyAnswers.$inferSelect;
export type CivicSurveyReceipt = typeof civicSurveyReceipts.$inferSelect;
export type CivicSurveyAggregate = typeof civicSurveyAggregates.$inferSelect;
export type CivicSurveyCorrection = typeof civicSurveyCorrections.$inferSelect;
export type CivicSurveyAuditEvent = typeof civicSurveyAuditEvents.$inferSelect;

// ─── CIPE Six-Domain Architecture: PETITION (migration 0081) ──────────────────
// Citizen-initiated (not org-initiated like the other five domains): a
// citizen drafts a petition, an organization can only optionally
// co-sponsor. Outcome is signature count vs. threshold plus a formal
// response-obligation record -- not a percentage distribution.
export const civicPetitions = pgTable("civic_petitions", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  title: varchar("title", { length: 512 }).notNull(),
  summaryOfIssue: text("summaryOfIssue").notNull(),
  fullPetitionText: text("fullPetitionText").notNull(),
  initiatingCitizenUserId: integer("initiatingCitizenUserId").notNull().references(() => users.id),
  sponsoringOrganizationId: integer("sponsoringOrganizationId").references(() => organizations.id, { onDelete: "set null" }),
  addressedToBody: varchar("addressedToBody", { length: 255 }).notNull(),
  jurisdiction: varchar("jurisdiction", { length: 64 }),
  county: varchar("county", { length: 128 }),
  legalBasis: varchar("legalBasis", { length: 255 }).notNull().default("Article 37 / Petition to Parliament (Procedure) Act 2012"),
  signatureThreshold: integer("signatureThreshold").notNull(),
  // draft (editable) -> collecting (frozen, signatures open) -> threshold_met -> submitted_to_body -> responded -> closed | archived
  status: varchar("status", { length: 32 }).notNull().default("draft"),
  submittedToBodyAt: timestamp("submittedToBodyAt"),
  responseReceivedAt: timestamp("responseReceivedAt"),
  responseSummary: text("responseSummary"),
  totalSignatures: integer("totalSignatures").notNull().default(0),
  isDemo: boolean("isDemo").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const civicPetitionSignatures = pgTable("civic_petition_signatures", {
  id: serial("id").primaryKey(),
  petitionId: integer("petitionId").notNull().references(() => civicPetitions.id),
  signerUserId: integer("signerUserId").notNull().references(() => users.id),
  identityHash: varchar("identityHash", { length: 128 }),
  county: varchar("county", { length: 128 }),
  comment: text("comment"),
  integrityHash: varchar("integrityHash", { length: 64 }),
  submissionChannel: varchar("submissionChannel", { length: 32 }).notNull().default("web"),
  signedAt: timestamp("signedAt").defaultNow().notNull(),
});

export const civicPetitionCorrections = pgTable("civic_petition_corrections", {
  id: serial("id").primaryKey(),
  petitionId: integer("petitionId").notNull().references(() => civicPetitions.id),
  correctedByUserId: integer("correctedByUserId").references(() => users.id, { onDelete: "set null" }),
  correctionType: varchar("correctionType", { length: 64 }).notNull(),
  fieldName: varchar("fieldName", { length: 128 }),
  previousValueJson: json("previousValueJson"),
  newValueJson: json("newValueJson"),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const civicPetitionAuditEvents = pgTable("civic_petition_audit_events", {
  id: serial("id").primaryKey(),
  petitionId: integer("petitionId").notNull().references(() => civicPetitions.id),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  actorRole: varchar("actorRole", { length: 32 }),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CivicPetition = typeof civicPetitions.$inferSelect;
export type CivicPetitionSignature = typeof civicPetitionSignatures.$inferSelect;
export type CivicPetitionCorrection = typeof civicPetitionCorrections.$inferSelect;
export type CivicPetitionAuditEvent = typeof civicPetitionAuditEvents.$inferSelect;

// ─── CIPE Six-Domain Architecture: HEARING (migration 0082, final domain) ─────
// A scheduling and record-of-proceedings problem, not an aggregation
// problem: a fixed time/venue, limited oral-submission slots, and a
// minutes/transcript outcome -- no percentage distribution exists for
// this domain at all.
export const civicHearings = pgTable("civic_hearings", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  title: varchar("title", { length: 512 }).notNull(),
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  scheduledStart: timestamp("scheduledStart").notNull(),
  scheduledEnd: timestamp("scheduledEnd"),
  venueName: varchar("venueName", { length: 255 }),
  venueAddress: text("venueAddress"),
  isVirtual: boolean("isVirtual").notNull().default(false),
  virtualLink: varchar("virtualLink", { length: 512 }),
  registrationOpensAt: timestamp("registrationOpensAt"),
  registrationClosesAt: timestamp("registrationClosesAt"),
  maxOralSubmissionSlots: integer("maxOralSubmissionSlots").notNull(),
  agendaText: text("agendaText"),
  relatedMandateUrl: varchar("relatedMandateUrl", { length: 512 }),
  jurisdiction: varchar("jurisdiction", { length: 64 }),
  county: varchar("county", { length: 128 }),
  // scheduled -> registration_open -> registration_closed -> held -> minutes_published -> archived | cancelled
  status: varchar("status", { length: 32 }).notNull().default("scheduled"),
  publishedByUserId: integer("publishedByUserId").references(() => users.id, { onDelete: "set null" }),
  isDemo: boolean("isDemo").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const civicHearingRegistrations = pgTable("civic_hearing_registrations", {
  id: serial("id").primaryKey(),
  hearingId: integer("hearingId").notNull().references(() => civicHearings.id),
  registrantUserId: integer("registrantUserId").references(() => users.id, { onDelete: "set null" }),
  registrantName: varchar("registrantName", { length: 255 }).notNull(),
  organizationRepresenting: varchar("organizationRepresenting", { length: 255 }),
  submissionTopic: text("submissionTopic"),
  slotNumber: integer("slotNumber"),
  status: varchar("status", { length: 24 }).notNull().default("confirmed"), // confirmed | waitlisted | cancelled | attended | no_show
  identityHash: varchar("identityHash", { length: 128 }),
  integrityHash: varchar("integrityHash", { length: 64 }),
  submissionChannel: varchar("submissionChannel", { length: 32 }).notNull().default("web"),
  registeredAt: timestamp("registeredAt").defaultNow().notNull(),
});

export const civicHearingMinutes = pgTable("civic_hearing_minutes", {
  id: serial("id").primaryKey(),
  hearingId: integer("hearingId").notNull().references(() => civicHearings.id),
  publishedByUserId: integer("publishedByUserId").references(() => users.id, { onDelete: "set null" }),
  minutesDocumentUrl: varchar("minutesDocumentUrl", { length: 512 }),
  transcriptText: text("transcriptText"),
  attendanceCount: integer("attendanceCount"),
  keyIssuesRaisedJson: json("keyIssuesRaisedJson"),
  publishedAt: timestamp("publishedAt").defaultNow().notNull(),
});

export const civicHearingCorrections = pgTable("civic_hearing_corrections", {
  id: serial("id").primaryKey(),
  hearingId: integer("hearingId").notNull().references(() => civicHearings.id),
  correctedByUserId: integer("correctedByUserId").references(() => users.id, { onDelete: "set null" }),
  correctionType: varchar("correctionType", { length: 64 }).notNull(),
  fieldName: varchar("fieldName", { length: 128 }),
  previousValueJson: json("previousValueJson"),
  newValueJson: json("newValueJson"),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const civicHearingAuditEvents = pgTable("civic_hearing_audit_events", {
  id: serial("id").primaryKey(),
  hearingId: integer("hearingId").notNull().references(() => civicHearings.id),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  actorRole: varchar("actorRole", { length: 32 }),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CivicHearing = typeof civicHearings.$inferSelect;
export type CivicHearingRegistration = typeof civicHearingRegistrations.$inferSelect;
export type CivicHearingMinutes = typeof civicHearingMinutes.$inferSelect;
export type CivicHearingCorrection = typeof civicHearingCorrections.$inferSelect;
export type CivicHearingAuditEvent = typeof civicHearingAuditEvents.$inferSelect;

// ─── Public Participation Engine redesign: real theme extraction (migration 0083) ───
// The first real theme-extraction cache -- previously `aiThemesJson`/
// `topSupportThemes` etc. were fields that existed only as an unfulfilled
// promise (always []). See server/_core/participationThemes.ts.
export const civicThemeAnalyses = pgTable("civic_theme_analyses", {
  id: serial("id").primaryKey(),
  domainType: varchar("domainType", { length: 24 }).notNull(),
  domainEntityId: integer("domainEntityId").notNull(),
  questionId: integer("questionId").notNull().default(0),
  themesJson: json("themesJson").notNull(),
  inputCount: integer("inputCount").notNull(),
  computedAt: timestamp("computedAt").defaultNow().notNull(),
  computedByModel: varchar("computedByModel", { length: 128 }),
});
export type CivicThemeAnalysis = typeof civicThemeAnalyses.$inferSelect;

// ─── CIPE: Civic Intelligence & Participation Engine ──────────────────────────
export const cipeDiscussions = pgTable("cipe_discussions", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  userId: integer("userId"),
  authorName: varchar("authorName", { length: 255 }).notNull(),
  authorRole: varchar("authorRole", { length: 64 }).notNull().default("citizen"),
  questionOrComment: text("questionOrComment").notNull(),
  category: varchar("category", { length: 64 }).notNull().default("clarification"),
  officialResponse: text("officialResponse"),
  respondedAt: timestamp("respondedAt"),
  respondedBy: varchar("respondedBy", { length: 255 }),
  upvotes: integer("upvotes").notNull().default(0),
  isPinned: boolean("isPinned").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const cipeMemoranda = pgTable("cipe_memoranda", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  submitterName: varchar("submitterName", { length: 255 }).notNull(),
  organizationName: varchar("organizationName", { length: 255 }),
  submitterType: varchar("submitterType", { length: 64 }).notNull().default("individual"),
  title: varchar("title", { length: 512 }).notNull(),
  executiveSummary: text("executiveSummary").notNull(),
  fullText: text("fullText"),
  documentUrl: varchar("documentUrl", { length: 512 }),
  keyRecommendations: json("keyRecommendations"),
  status: varchar("status", { length: 64 }).notNull().default("submitted"),
  submittedAt: timestamp("submittedAt").defaultNow(),
  verificationId: integer("verificationId"),
  identityHash: varchar("identityHash", { length: 128 }),
  isIdentityVerified: boolean("isIdentityVerified").notNull().default(false),
});

// ─── CIPE Identity Verification & Privacy Protection ──────────────────────────
export const cipeIdentityVerifications = pgTable("cipe_identity_verifications", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  sessionToken: varchar("sessionToken", { length: 128 }),
  nationalIdHash: varchar("nationalIdHash", { length: 128 }).notNull(),
  idNumberHash: varchar("idNumberHash", { length: 128 }),
  maskedNationalId: varchar("maskedNationalId", { length: 32 }).notNull(),
  phoneHash: varchar("phoneHash", { length: 128 }).notNull(),
  phoneNumberHash: varchar("phoneNumberHash", { length: 128 }),
  maskedPhone: varchar("maskedPhone", { length: 32 }).notNull(),
  fullName: varchar("fullName", { length: 255 }),
  isVerified: boolean("isVerified").default(false).notNull(),
  otpCode: varchar("otpCode", { length: 12 }).notNull(),
  otpExpiresAt: timestamp("otpExpiresAt").notNull(),
  status: varchar("status", { length: 32 }).notNull().default("pending"), // "pending" | "verified" | "expired" | "failed"
  attempts: integer("attempts").notNull().default(0),
  verificationToken: varchar("verificationToken", { length: 128 }).unique(),
  verifiedAt: timestamp("verifiedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CipeIdentityVerification = typeof cipeIdentityVerifications.$inferSelect;
export type InsertCipeIdentityVerification = typeof cipeIdentityVerifications.$inferInsert;

export const cipeAnalyticsDaily = pgTable("cipe_analytics_daily", {
  id: serial("id").primaryKey(),
  consultationId: integer("consultationId").notNull(),
  date: varchar("date", { length: 32 }).notNull(),
  viewsCount: integer("viewsCount").notNull().default(0),
  readingCompletionCount: integer("readingCompletionCount").notNull().default(0),
  askHakiQuestionsCount: integer("askHakiQuestionsCount").notNull().default(0),
  responsesCount: integer("responsesCount").notNull().default(0),
  memorandaCount: integer("memorandaCount").notNull().default(0),
  countyDistributionJson: json("countyDistributionJson"),
  topConcernThemesJson: json("topConcernThemesJson"),
  topSupportThemesJson: json("topSupportThemesJson"),
});

// ─── Service Partner Directory ───────────────────────────────────────────────
export const servicePartners = pgTable("service_partners", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  partnerType: text("partnerType").notNull().default("other"), // "legal_aid" | "medical" | "counseling" | "government_agency" | "ngo" | "other"
  description: text("description"),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  logoUrl: varchar("logoUrl", { length: 512 }),
  isVerified: boolean("isVerified").notNull().default(false),
  verificationDate: timestamp("verificationDate"),

  // Foundational Remediation reconciliation: supersedes the lateral
  // businessProfileId/ckmOrganisationId bridge (migration
  // 0032_service_partners_lateral_bridge_superseded.sql, never applied)
  // with the canonical organizationId -> organizations.id bridge, the same
  // pattern used by business_profiles/ckm_organisations/institutions
  // (migration 0029). Nullable, admin-gated linking only (never
  // self-service — same impersonation-risk reasoning as Gate 1).
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),

  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const partnerLocations = pgTable("partner_locations", {
  id: serial("id").primaryKey(),
  partnerId: integer("partnerId").notNull(),
  name: varchar("name", { length: 255 }),
  address: text("address").notNull(),
  county: varchar("county", { length: 100 }).notNull(),
  subCounty: varchar("subCounty", { length: 100 }),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 255 }),
  operatingHours: json("operatingHours"),
  isPrimary: boolean("isPrimary").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const partnerServices = pgTable("partner_services", {
  id: serial("id").primaryKey(),
  partnerId: integer("partnerId").notNull(),
  serviceName: varchar("serviceName", { length: 255 }).notNull(),
  serviceDescription: text("serviceDescription"),
  costType: text("costType").notNull().default("free"), // "free" | "sliding_scale" | "fixed_fee" | "variable"
  costAmount: decimal("costAmount", { precision: 15, scale: 2 }),
  costNotes: text("costNotes"),
  timelineEstimate: varchar("timelineEstimate", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const partnerReviews = pgTable("partner_reviews", {
  id: serial("id").primaryKey(),
  partnerId: integer("partnerId").notNull(),
  userId: integer("userId").notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  isVerifiedStay: boolean("isVerifiedStay").notNull().default(false),
  status: text("status").notNull().default("pending"), // "pending" | "published" | "flagged" | "removed"
  createdAt: timestamp("createdAt").defaultNow(),
});

export type ServicePartner = typeof servicePartners.$inferSelect;
export type PartnerLocation = typeof partnerLocations.$inferSelect;
export type PartnerService = typeof partnerServices.$inferSelect;
export type PartnerReview = typeof partnerReviews.$inferSelect;

// ─── Resource Hub & Document Library ─────────────────────────────────────────
export const resourceCategories = pgTable("resource_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  description: text("description"),
  iconName: varchar("iconName", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  categoryId: integer("categoryId").notNull(),
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  description: text("description"),
  resourceType: text("resourceType").notNull().default("guide"), // "guide" | "template" | "form" | "checklist" | "law_summary"
  content: text("content"),
  fileUrl: varchar("fileUrl", { length: 512 }),
  fileSize: integer("fileSize"),
  fileFormat: varchar("fileFormat", { length: 10 }),
  isFeatured: boolean("isFeatured").notNull().default(false),
  viewCount: integer("viewCount").notNull().default(0),
  downloadCount: integer("downloadCount").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const resourceTags = pgTable("resource_tags", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
});

export const resourcesToTags = pgTable("resources_to_tags", {
  resourceId: integer("resourceId").notNull(),
  tagId: integer("tagId").notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.resourceId, t.tagId] }),
}));

export type ResourceCategory = typeof resourceCategories.$inferSelect;
export type Resource = typeof resources.$inferSelect;
export type ResourceTag = typeof resourceTags.$inferSelect;

// ─── Feedback & Support System ───────────────────────────────────────────────
export const supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  category: text("category").notNull().default("other"), // "technical" | "legal_content" | "roadmap_help" | "partnership" | "other"
  priority: text("priority").notNull().default("medium"), // "low" | "medium" | "high" | "urgent"
  status: text("status").notNull().default("open"), // "open" | "in_progress" | "resolved" | "closed"
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const ticketMessages = pgTable("ticket_messages", {
  id: serial("id").primaryKey(),
  ticketId: integer("ticketId").notNull(),
  senderId: integer("senderId").notNull(),
  message: text("message").notNull(),
  isAdminMessage: boolean("isAdminMessage").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const platformFeedback = pgTable("platform_feedback", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  rating: integer("rating").notNull(),
  category: varchar("category", { length: 100 }),
  comment: text("comment"),
  isPublic: boolean("isPublic").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type SupportTicket = typeof supportTickets.$inferSelect;
export type TicketMessage = typeof ticketMessages.$inferSelect;
export type PlatformFeedback = typeof platformFeedback.$inferSelect;

// ─── Institutional Service Intelligence ──────────────────────────────────────
export const institutions = pgTable("institutions", {
  id: serial("id").primaryKey(),
  // Foundational Remediation Phase 5 / ADR-001, tightened by the Canonical
  // Organization Architecture (migration 0071): every institutions row must
  // reference a real canonical organization -- NOT NULL since 0071, once
  // every existing row was confirmed backfilled. ON DELETE CASCADE since
  // migration 0074 -- SET NULL is impossible once the column is NOT NULL
  // (a real bug in 0071, caught when a test tried to hard-delete an
  // organizations row and Postgres correctly refused); organizations are
  // never hard-deleted in production (see the status='merged' soft-delete
  // convention), but a controlled hard-delete path (test cleanup, a future
  // admin purge tool) must not error, and CASCADE is the only coherent
  // choice once this column can't be null. Migration 0029's uniqueness
  // constraint (at most one institutions row per organization) stays as-is.
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  institutionType: text("institutionType").notNull().default("other"), // "ministry" | "state_agency" | "regulatory_body" | "county_government" | "judiciary" | "other"
  description: text("description"),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  // Canonical Organization Taxonomy: points at the deepest classified node
  // in organizationSectorTaxonomy. institutions had zero taxonomy linkage
  // before this (and has zero real seeded rows as of this migration).
  sectorTaxonomyId: integer("sectorTaxonomyId").references(() => organizationSectorTaxonomy.id, { onDelete: "set null" }),
  logoUrl: varchar("logoUrl", { length: 512 }),
  adminUserId: integer("adminUserId"),
  isVerified: boolean("isVerified").notNull().default(false),
  verifiedAt: timestamp("verifiedAt"),
  verifiedBy: integer("verifiedBy"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const serviceCatalogue = pgTable("service_catalogue", {
  id: serial("id").primaryKey(),
  institutionId: integer("institutionId").notNull(),
  serviceName: varchar("serviceName", { length: 255 }).notNull(),
  serviceDescription: text("serviceDescription"),
  serviceCategory: varchar("serviceCategory", { length: 128 }),
  statedDeliveryTimeLabel: varchar("statedDeliveryTimeLabel", { length: 128 }),
  operatingHours: varchar("operatingHours", { length: 255 }),
  serviceChannel: text("serviceChannel").notNull().default("in_person"), // "in_person" | "online" | "phone" | "hybrid" | "other"
  officialSourceUrl: varchar("officialSourceUrl", { length: 512 }),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const serviceMetricDefinitions = pgTable("service_metric_definitions", {
  id: serial("id").primaryKey(),
  institutionId: integer("institutionId").notNull(),
  metricName: varchar("metricName", { length: 255 }).notNull(),
  metricDescription: text("metricDescription"),
  unit: varchar("unit", { length: 64 }),
  collectionMethod: text("collectionMethod").notNull().default("self_reported"), // "self_reported" | "citizen_reported" | "operational_data" | "survey" | "other"
  methodology: text("methodology"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const metricObservations = pgTable("metric_observations", {
  id: serial("id").primaryKey(),
  metricDefinitionId: integer("metricDefinitionId").notNull(),
  observedValue: decimal("observedValue", { precision: 12, scale: 4 }).notNull(),
  observationDate: date("observationDate").notNull(),
  collectionPeriodStart: date("collectionPeriodStart"),
  collectionPeriodEnd: date("collectionPeriodEnd"),
  sampleSize: integer("sampleSize"),
  dataQualityState: text("dataQualityState").notNull().default("raw"), // "raw" | "reviewed" | "verified" | "disputed"
  sourceNote: text("sourceNote"),
  recordedBy: integer("recordedBy"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const institutionResponses = pgTable("institution_responses", {
  id: serial("id").primaryKey(),
  institutionId: integer("institutionId").notNull(),
  relatedEntityType: text("relatedEntityType").notNull().default("other"), // "metric_observation" | "moderation_report" | "notice" | "other"
  relatedEntityId: integer("relatedEntityId"),
  responseText: text("responseText").notNull(),
  respondedBy: integer("respondedBy"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const correctionRequests = pgTable("correction_requests", {
  id: serial("id").primaryKey(),
  institutionId: integer("institutionId").notNull(),
  relatedEntityType: varchar("relatedEntityType", { length: 64 }),
  relatedEntityId: integer("relatedEntityId"),
  requestDescription: text("requestDescription").notNull(),
  status: text("status").notNull().default("open"), // "open" | "under_review" | "resolved" | "dismissed"
  requestedBy: integer("requestedBy"),
  reviewedBy: integer("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type Institution = typeof institutions.$inferSelect;
export type ServiceCatalogueItem = typeof serviceCatalogue.$inferSelect;
export type ServiceMetricDefinition = typeof serviceMetricDefinitions.$inferSelect;
export type MetricObservation = typeof metricObservations.$inferSelect;

// ─── Jurisdictions (Gate 5 correction) ────────────────────────────────────────
// A real canonical jurisdiction registry -- ISO code, currency,
// administrative levels, legal framework -- rather than loose free-text
// country/currency strings scattered across organization tables. Kenya is
// seeded as the first, authoritative entry ("Kenya-first"); the table itself
// is jurisdiction-agnostic and adding a second country requires inserting a
// row here, never a schema or code change ("not Kenya-hardcoded").
export const jurisdictions = pgTable("jurisdictions", {
  id: serial("id").primaryKey(),
  isoCode: varchar("isoCode", { length: 8 }).notNull().unique(), // "KE"
  name: varchar("name", { length: 128 }).notNull(), // "Kenya"
  currency: varchar("currency", { length: 8 }).notNull(), // "KES"
  legalFrameworkNote: text("legalFrameworkNote"), // e.g. "Constitution of Kenya (2010)"
  legalFrameworkUrl: varchar("legalFrameworkUrl", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type Jurisdiction = typeof jurisdictions.$inferSelect;

export const jurisdictionAdministrativeLevels = pgTable("jurisdiction_administrative_levels", {
  id: serial("id").primaryKey(),
  jurisdictionId: integer("jurisdictionId").notNull(),
  code: varchar("code", { length: 20 }).notNull(), // "KE-047"
  name: varchar("name", { length: 128 }).notNull(), // "Nairobi County"
  level: varchar("level", { length: 32 }).notNull(), // "county" | "region" | "province" | organization-defined
  // Canonical Organization Architecture: was flat (every row tagged with a
  // string `level`, no nesting) -- additive self-FK enables County ->
  // Sub-county -> Ward for Kenya and an equivalent depth for any future
  // jurisdiction, with no new table.
  parentId: integer("parentId").references((): AnyPgColumn => jurisdictionAdministrativeLevels.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt").defaultNow(),
}, (table) => ({
  jurisdictionCodeUnique: unique("jurisdiction_admin_levels_code_unique").on(table.jurisdictionId, table.code),
}));

// ─── Foundational Remediation Phase 5 — Canonical Organization Identity ──────
// Global, jurisdiction-agnostic (Phase 4 Architecture Decision Gate ADR-001).
// A NEW minimal table, not any existing table promoted. No jurisdiction
// field here by design -- jurisdiction is exclusively a property of
// organizationJurisdictionalPresences below. Empty by design in Phase 5;
// population is a later, separately-gated phase. Real FKs are declared
// here (unlike most of this file's existing tables) per the approved
// remediation plan's explicit requirement that new tables be FK-enforced
// in both Postgres and Drizzle -- a deliberate improvement, not the
// established convention elsewhere in this file.
export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  canonicalName: varchar("canonicalName", { length: 255 }).notNull(),
  orgType: text("orgType").notNull(), // "government" | "business" | "ngo" | "institution" | "regulatory" | "other"
  // DEPRECATED (Canonical Organization Architecture): confirmed zero rows
  // populated and zero read/write references anywhere in server/ or
  // client/ -- superseded by organization_relationships (relationshipType
  // 'parent_of'/'subsidiary_of'/etc.), which supports a real vocabulary of
  // relationship types instead of one bare parent pointer. Column kept,
  // not dropped (never populated, so nothing to migrate) -- do not write to
  // this column in new code.
  globalParentOrganizationId: integer("globalParentOrganizationId").references((): AnyPgColumn => organizations.id, { onDelete: "set null" }),
  verificationStatus: text("verificationStatus").notNull().default("unverified"), // "verified" | "unverified" | "stale" | "critical"
  // Canonical Organization Architecture: stable external identifier for
  // APIs/URLs, decoupled from the internal serial PK.
  publicId: uuid("publicId").notNull().defaultRandom(),
  // "active" | "merged" | "inactive" -- lets a confirmed duplicate be
  // retired (pointing to the survivor via organization_merge_map) without
  // ever hard-deleting a canonical organization row.
  status: varchar("status", { length: 24 }).notNull().default("active"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, (table) => ({
  publicIdUnique: unique("organizations_public_id_unique").on(table.publicId),
}));
export type OrganizationRow = typeof organizations.$inferSelect;
export type InsertOrganization = typeof organizations.$inferInsert;

// ─── Canonical Organization Architecture ────────────────────────────────────
// One real-world organization = one canonical `organizations` row.
// Specialized profile tables (business_profiles/ckm_organisations/
// institutions) are extensions of that identity, not competing identity
// systems -- an organization may legitimately have zero, one, or several
// (a state corporation with government AND business characteristics; a
// university hospital with institutional, healthcare, research, and
// commercial characteristics). No cross-table exclusivity is enforced here;
// migration 0029's existing per-table partial unique index on organizationId
// stays as-is (it only guarantees at most one row *within* a given profile
// table per organization). Every table below carries a real, NOT NULL FK to
// organizations.id -- no organization-related concern lives only inside a
// JSON blob column or a profile-table-specific field anymore.

export const organizationNames = pgTable("organization_names", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  nameText: varchar("nameText", { length: 255 }).notNull(),
  // Generated column (lower(immutable_unaccent(nameText))) -- read-only from
  // the application side, Postgres maintains it. Declared here as a plain
  // column so Drizzle can select/filter/index on it; never written to.
  normalizedName: varchar("normalizedName", { length: 255 }),
  nameType: varchar("nameType", { length: 32 }).notNull().default("alias"), // legal | trading | acronym | alias | former | local_translation
  languageCode: varchar("languageCode", { length: 8 }).notNull().default("en"),
  isPrimary: boolean("isPrimary").notNull().default(false),
  validFrom: timestamp("validFrom"),
  validTo: timestamp("validTo"),
  sourceId: integer("sourceId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type OrganizationNameRow = typeof organizationNames.$inferSelect;
export type InsertOrganizationName = typeof organizationNames.$inferInsert;

export const organizationClassifications = pgTable("organization_classifications", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  taxonomyNodeId: integer("taxonomyNodeId").notNull().references(() => organizationSectorTaxonomy.id, { onDelete: "cascade" }),
  isPrimary: boolean("isPrimary").notNull().default(false),
  confidence: varchar("confidence", { length: 16 }),
  classifiedBy: varchar("classifiedBy", { length: 32 }).notNull().default("system"),
  classifiedAt: timestamp("classifiedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type OrganizationClassificationRow = typeof organizationClassifications.$inferSelect;
export type InsertOrganizationClassification = typeof organizationClassifications.$inferInsert;

export const organizationLocations = pgTable("organization_locations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  locationType: varchar("locationType", { length: 32 }).notNull().default("branch"), // headquarters | registered_office | branch | regional_office | county_office | service_centre | campus | facility | operational_site
  addressLine1: text("addressLine1"),
  addressLine2: text("addressLine2"),
  city: varchar("city", { length: 128 }),
  administrativeAreaId: integer("administrativeAreaId").references(() => jurisdictionAdministrativeLevels.id, { onDelete: "set null" }),
  countryJurisdictionId: integer("countryJurisdictionId").references(() => jurisdictions.id, { onDelete: "set null" }),
  postalCode: varchar("postalCode", { length: 32 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  isPrimary: boolean("isPrimary").notNull().default(false),
  sourceId: integer("sourceId"),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type OrganizationLocationRow = typeof organizationLocations.$inferSelect;
export type InsertOrganizationLocation = typeof organizationLocations.$inferInsert;

export const organizationJurisdictionCoverage = pgTable("organization_jurisdiction_coverage", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  jurisdictionId: integer("jurisdictionId").notNull().references(() => jurisdictions.id, { onDelete: "cascade" }),
  coverageType: varchar("coverageType", { length: 32 }).notNull(), // legal | operational | service | regulatory | incorporation
  sourceId: integer("sourceId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  coverageUnique: unique("organization_jurisdiction_coverage_unique").on(table.organizationId, table.jurisdictionId, table.coverageType),
}));
export type OrganizationJurisdictionCoverageRow = typeof organizationJurisdictionCoverage.$inferSelect;

export const organizationRelationships = pgTable("organization_relationships", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  fromOrganizationId: integer("fromOrganizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  toOrganizationId: integer("toOrganizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  relationshipType: varchar("relationshipType", { length: 32 }).notNull(), // parent_of | child_of | owns | owned_by | regulates | regulated_by | supervises | supervised_by | licenses | licensed_by | accredits | accredited_by | partners_with | member_of | subsidiary_of | successor_of | predecessor_of | affiliated_with | merged_into
  validFrom: timestamp("validFrom"),
  validTo: timestamp("validTo"),
  sourceId: integer("sourceId"),
  confidence: varchar("confidence", { length: 16 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  relUnique: unique("organization_relationships_unique").on(table.fromOrganizationId, table.toOrganizationId, table.relationshipType),
  notSelf: check("organization_relationships_not_self", rawSql`${table.fromOrganizationId} <> ${table.toOrganizationId}`),
}));
export type OrganizationRelationshipRow = typeof organizationRelationships.$inferSelect;
export type InsertOrganizationRelationship = typeof organizationRelationships.$inferInsert;

export const organizationServices = pgTable("organization_services", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  serviceName: varchar("serviceName", { length: 255 }).notNull(),
  description: text("description"),
  taxonomyNodeId: integer("taxonomyNodeId").references(() => organizationSectorTaxonomy.id, { onDelete: "set null" }),
  locationId: integer("locationId").references(() => organizationLocations.id, { onDelete: "set null" }),
  deliveryChannel: varchar("deliveryChannel", { length: 32 }).notNull().default("in_person"), // in_person | online | phone | hybrid
  sourceId: integer("sourceId"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type OrganizationServiceRow = typeof organizationServices.$inferSelect;
export type InsertOrganizationService = typeof organizationServices.$inferInsert;

export const organizationContacts = pgTable("organization_contacts", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  locationId: integer("locationId").references(() => organizationLocations.id, { onDelete: "set null" }),
  contactType: varchar("contactType", { length: 24 }).notNull(), // phone | whatsapp | email | website | social | emergency
  value: text("value").notNull(),
  label: varchar("label", { length: 128 }),
  isPrimary: boolean("isPrimary").notNull().default(false),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type OrganizationContactRow = typeof organizationContacts.$inferSelect;

export const organizationVerifications = pgTable("organization_verifications", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  verificationType: varchar("verificationType", { length: 32 }).notNull(), // identity | registration | address | ownership | regulatory_license
  status: varchar("status", { length: 32 }).notNull().default("unverified"),
  verifiedBy: varchar("verifiedBy", { length: 32 }), // system | admin | third_party_registry | self_attested
  verifiedAt: timestamp("verifiedAt"),
  expiresAt: timestamp("expiresAt"),
  evidenceRef: text("evidenceRef"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type OrganizationVerificationRow = typeof organizationVerifications.$inferSelect;
export type InsertOrganizationVerification = typeof organizationVerifications.$inferInsert;

export const organizationSources = pgTable("organization_sources", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  fieldName: varchar("fieldName", { length: 64 }),
  sourceType: varchar("sourceType", { length: 32 }).notNull(), // seed | admin_entered | self_submitted | government_registry_import | user_correction | web_research
  sourceReference: text("sourceReference"),
  confidence: varchar("confidence", { length: 16 }),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});
export type OrganizationSourceRow = typeof organizationSources.$inferSelect;
export type InsertOrganizationSource = typeof organizationSources.$inferInsert;

export const organizationIdentifiers = pgTable("organization_identifiers", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  identifierType: varchar("identifierType", { length: 64 }).notNull(),
  identifierValue: varchar("identifierValue", { length: 255 }).notNull(),
  issuer: varchar("issuer", { length: 255 }),
  jurisdictionId: integer("jurisdictionId").references(() => jurisdictions.id, { onDelete: "set null" }),
  validFrom: timestamp("validFrom"),
  validTo: timestamp("validTo"),
  isPrimary: boolean("isPrimary").notNull().default(false),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type OrganizationIdentifierRow = typeof organizationIdentifiers.$inferSelect;
export type InsertOrganizationIdentifier = typeof organizationIdentifiers.$inferInsert;

export const organizationMergeMap = pgTable("organization_merge_map", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  retiredOrganizationId: integer("retiredOrganizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  canonicalOrganizationId: integer("canonicalOrganizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  reason: text("reason"),
  mergedAt: timestamp("mergedAt").defaultNow().notNull(),
}, (table) => ({
  retiredUnique: unique("organization_merge_map_retired_unique").on(table.retiredOrganizationId),
  notSelf: check("organization_merge_map_not_self", rawSql`${table.retiredOrganizationId} <> ${table.canonicalOrganizationId}`),
}));
export type OrganizationMergeMapRow = typeof organizationMergeMap.$inferSelect;
export type InsertOrganizationMergeMap = typeof organizationMergeMap.$inferInsert;

export const organizationDedupReview = pgTable("organization_dedup_review", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  subjectTable: varchar("subjectTable", { length: 32 }).notNull(),
  subjectId: integer("subjectId").notNull(),
  candidateOrganizationIds: json("candidateOrganizationIds"),
  reason: text("reason").notNull(),
  confidenceScore: real("confidenceScore"),
  status: varchar("status", { length: 24 }).notNull().default("pending"), // pending | resolved | rejected
  resolvedBy: integer("resolvedBy"),
  resolvedAt: timestamp("resolvedAt"),
  resolutionNotes: text("resolutionNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type OrganizationDedupReviewRow = typeof organizationDedupReview.$inferSelect;
export type InsertOrganizationDedupReview = typeof organizationDedupReview.$inferInsert;

// ─── Classification dimensions (frontend-orchestration directive) ─────────
// Sector (organization_sector_taxonomy, above) is one dimension among
// several. Institution type ("Ministry", "Regulatory Authority", "State
// Corporation") and government level ("National"/"County") are independent,
// flat controlled vocabularies -- never collapsed into a sector label like
// "Government -- Water Regulation".
export const organizationInstitutionTypes = pgTable("organization_institution_types", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  label: varchar("label", { length: 128 }).notNull(),
  description: text("description"),
  sortOrder: integer("sortOrder").notNull().default(0),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type OrganizationInstitutionTypeRow = typeof organizationInstitutionTypes.$inferSelect;

export const organizationInstitutionTypeLinks = pgTable("organization_institution_type_links", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  institutionTypeId: integer("institutionTypeId").notNull().references(() => organizationInstitutionTypes.id, { onDelete: "cascade" }),
  isPrimary: boolean("isPrimary").notNull().default(true),
  classifiedBy: varchar("classifiedBy", { length: 32 }).notNull().default("system"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  orgTypeUnique: unique("organization_institution_type_links_org_type_unique").on(table.organizationId, table.institutionTypeId),
}));
export type OrganizationInstitutionTypeLinkRow = typeof organizationInstitutionTypeLinks.$inferSelect;

export const organizationGovernmentLevels = pgTable("organization_government_levels", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  label: varchar("label", { length: 64 }).notNull(),
  sortOrder: integer("sortOrder").notNull().default(0),
});
export type OrganizationGovernmentLevelRow = typeof organizationGovernmentLevels.$inferSelect;

export const organizationGovernmentLevelLinks = pgTable("organization_government_level_links", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  governmentLevelId: integer("governmentLevelId").notNull().references(() => organizationGovernmentLevels.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  orgLevelUnique: unique("organization_government_level_links_org_level_unique").on(table.organizationId, table.governmentLevelId),
}));
export type OrganizationGovernmentLevelLinkRow = typeof organizationGovernmentLevelLinks.$inferSelect;

// ─── Foundational Remediation Phase 5 — Jurisdictional Presence ─────────────
// Where/how a canonical organization exists within a jurisdiction --
// headquarters, subsidiary, branch, franchise, etc. An organization must
// never need a new organizations row merely to gain a new presence.
export const organizationJurisdictionalPresences = pgTable("organization_jurisdictional_presences", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  jurisdictionId: integer("jurisdictionId").notNull().references(() => jurisdictions.id, { onDelete: "restrict" }),
  presenceType: text("presenceType").notNull(), // "headquarters" | "subsidiary" | "branch" | "franchise" | "representative_office" | "other"
  legalRegistrationNumber: varchar("legalRegistrationNumber", { length: 128 }),
  legalName: varchar("legalName", { length: 255 }),
  registrationStatus: text("registrationStatus").notNull().default("active"), // "active" | "dissolved" | "suspended" | "pending"
  registeredAt: timestamp("registeredAt"),
  parentPresenceId: integer("parentPresenceId").references((): AnyPgColumn => organizationJurisdictionalPresences.id, { onDelete: "set null" }),
  isPrimary: boolean("isPrimary").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type OrganizationJurisdictionalPresenceRow = typeof organizationJurisdictionalPresences.$inferSelect;
export type InsertOrganizationJurisdictionalPresence = typeof organizationJurisdictionalPresences.$inferInsert;

// ─── Foundational Remediation Phase 5 — Organization Membership ─────────────
// Reusable, platform-wide organization membership/authorization primitive
// (ADR-002) -- not OIC-specific. Structure only: no enforcement logic is
// wired to this table yet (that is a later, separately-gated phase).
export const organizationMemberships = pgTable("organization_memberships", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // "owner" | "admin" | "editor" | "contributor" | "verifier" | "viewer" | "delegated"
  status: text("status").notNull().default("pending"), // "active" | "pending" | "revoked" | "suspended"
  scopeType: text("scopeType").notNull().default("organization"), // "organization" | "presence"
  scopePresenceId: integer("scopePresenceId").references(() => organizationJurisdictionalPresences.id, { onDelete: "set null" }),
  invitedBy: integer("invitedBy").references(() => users.id, { onDelete: "set null" }),
  invitedAt: timestamp("invitedAt"),
  revokedBy: integer("revokedBy").references(() => users.id, { onDelete: "set null" }),
  revokedAt: timestamp("revokedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, (table) => ({
  orgUserUnique: unique("org_memberships_org_user_unique").on(table.organizationId, table.userId),
}));
export type OrganizationMembershipRow = typeof organizationMemberships.$inferSelect;
export type InsertOrganizationMembership = typeof organizationMemberships.$inferInsert;

// ─── Organization Intelligence Center subscriptions (migration 0062) ───────
// Real subscription state gating OIC analytics access. No payment gateway
// (M-Pesa/Stripe/Paystack/etc.) is integrated anywhere in this codebase --
// paid plans are a real request/activation flow (status starts
// "pending_payment", an admin activates it once payment is actually
// received out-of-band), never a fabricated instant-checkout success. The
// trial plan needs no payment and activates immediately.
export const organizationSubscriptions = pgTable("organization_subscriptions", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  plan: varchar("plan", { length: 16 }).notNull(), // "trial" | "monthly" | "annual" (billing cadence)
  // Which organization_plans.slug this row is for -- "organization_intelligence"
  // for every pre-2026-10-02 row (the only plan this table originally
  // represented, backfilled via the column default), "professional" for
  // the HAKI commercial packages Phase 2 generalization. Free text, not a
  // DB-level FK, matching organization_plans.slug's own free-text-with-
  // application-level-integrity convention.
  planSlug: varchar("planSlug", { length: 32 }).notNull().default("organization_intelligence"),
  status: varchar("status", { length: 24 }).notNull().default("pending_payment"), // "active" | "pending_payment" | "expired" | "cancelled"
  amountKsh: integer("amountKsh"), // null for trial
  startedAt: timestamp("startedAt"),
  expiresAt: timestamp("expiresAt"),
  requestedByUserId: integer("requestedByUserId").references(() => users.id, { onDelete: "set null" }),
  activatedByUserId: integer("activatedByUserId").references(() => users.id, { onDelete: "set null" }),
  activatedAt: timestamp("activatedAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type OrganizationSubscriptionRow = typeof organizationSubscriptions.$inferSelect;
export type InsertOrganizationSubscription = typeof organizationSubscriptions.$inferInsert;

// ─── HAKI commercial packages (2026-10-02) ──────────────────────────────────
// The public-facing plan catalog backing the /pricing page -- deliberately a
// real, admin-editable table (same reasoning as advertisementPlans: prices
// are business decisions that change over time and must not require a code
// deploy to update) rather than hardcoded copy in the page component.
// Deliberately NOT yet wired to feature enforcement anywhere (no
// canAccess()-style entitlement service exists yet) -- this table is the
// plan catalog/display layer only. The real, working paid gates today are
// organization_subscriptions (Organization Intelligence tier) and
// advertisementPlans (Sponsored Placement); this table is additive, not a
// replacement for either.
export const organizationPlans = pgTable("organization_plans", {
  id: serial("id").primaryKey(),
  // "starter" | "professional" | "organization_intelligence" | "enterprise" | "haki_intelligence"
  slug: varchar("slug", { length: 32 }).notNull().unique(),
  name: varchar("name", { length: 64 }).notNull(),
  tagline: text("tagline").notNull(),
  // null = free (Starter) or not applicable (custom-priced tiers)
  priceKesMonthly: integer("priceKesMonthly"),
  priceKesAnnual: integer("priceKesAnnual"),
  // Overrides the computed "KSh X / month" display -- used for "Free
  // Forever", "From KSh 49,999 / month", and "Custom".
  priceLabel: varchar("priceLabel", { length: 64 }).notNull(),
  // This tier's OWN feature bullets (not cumulative) -- the page renders
  // "Everything in [previous tier], plus:" from sortOrder, then these.
  features: json("features").$type<string[]>().notNull(),
  ctaLabel: varchar("ctaLabel", { length: 64 }).notNull(),
  // "register" | "oic" | "support" -- resolved to a real route client-side,
  // never a raw URL stored here (keeps routing changes out of plan data).
  ctaType: varchar("ctaType", { length: 16 }).notNull(),
  isPopular: boolean("isPopular").notNull().default(false),
  sortOrder: integer("sortOrder").notNull(),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type OrganizationPlanRow = typeof organizationPlans.$inferSelect;
export type InsertOrganizationPlan = typeof organizationPlans.$inferInsert;

// ─── Emergency Architecture Phase 2 — Capability Model (migration 0034) ─────
// Structured, queryable capability model. Additive; connects to the
// canonical organizations table above -- no second organization graph.
// Reusable outside the Emergency domain by design.
export const capabilities = pgTable("capabilities", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  domainGroup: varchar("domainGroup", { length: 64 }).notNull().default("general"),
  isActive: boolean("isActive").notNull().default(true),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type CapabilityRow = typeof capabilities.$inferSelect;
export type InsertCapability = typeof capabilities.$inferInsert;

// Static capability claim, provenance-aware -- deliberately NOT live
// capacity/operational status (that is a separate, time-bounded
// FactAssertion concept, a later phase). An organization may re-claim a
// capability after a prior claim was retracted (isActive=false); uniqueness
// among active rows is enforced in the database by a partial unique index
// (migration 0034, same pattern as migration 0029) that schema.ts does not
// mirror, consistent with how other partial indexes in this file are handled.
export const organizationCapabilities = pgTable("organization_capabilities", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  capabilityId: integer("capabilityId").notNull().references(() => capabilities.id, { onDelete: "restrict" }),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"), // "unverified" | "verified" | "stale" | "critical"
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  sourceName: varchar("sourceName", { length: 255 }),
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  notes: text("notes"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type OrganizationCapabilityRow = typeof organizationCapabilities.$inferSelect;
export type InsertOrganizationCapability = typeof organizationCapabilities.$inferInsert;

// ─── Emergency Architecture Phase 3 — Dimension/Scenario Taxonomy (migration 0035) ─
// Formalizes, as a first-class table, the same domain-group vocabulary
// "capabilities.domainGroup" already uses informally. Reusable: any future
// scenario-taxonomy feature can read this table without an Emergency-only
// assumption baked in.
export const emergencyDimensionTypes = pgTable("emergency_dimension_types", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type EmergencyDimensionTypeRow = typeof emergencyDimensionTypes.$inferSelect;
export type InsertEmergencyDimensionType = typeof emergencyDimensionTypes.$inferInsert;

// Canonical, queryable vocabulary of nameable emergency situations. Each
// scenario carries exactly one primary dimension; mapping a scenario to the
// capabilities actually needed to respond to it is deliberately deferred to
// the Incident/ResponseAction phases (0036/0037) that consume this
// vocabulary, not decided here.
export const emergencyScenarios = pgTable("emergency_scenarios", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  dimensionTypeId: integer("dimensionTypeId").notNull().references(() => emergencyDimensionTypes.id, { onDelete: "restrict" }),
  isActive: boolean("isActive").notNull().default(true),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type EmergencyScenarioRow = typeof emergencyScenarios.$inferSelect;
export type InsertEmergencyScenario = typeof emergencyScenarios.$inferInsert;

// ─── Emergency Architecture Phase 4 — Incident Foundation (migration 0036) ──
// A real, live occurrence of an emergency_scenario. Empty by design --
// incidents are events, not vocabulary, so none are seeded. Response
// assignment (who/what capability is responding) is deliberately deferred
// to ResponseAction (0037), which consumes this table -- not decided here.
export const incidents = pgTable("incidents", {
  id: serial("id").primaryKey(),
  scenarioId: integer("scenarioId").notNull().references(() => emergencyScenarios.id, { onDelete: "restrict" }),
  reportedByUserId: integer("reportedByUserId").references(() => users.id, { onDelete: "set null" }),
  status: text("status").notNull().default("reported"), // "reported" | "acknowledged" | "in_progress" | "resolved" | "closed" | "false_report"
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  locationDescription: text("locationDescription"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  // Structured operational location (migration 0085), all nullable and
  // never auto-filled -- a real Kenyan report ("near the bridge after the
  // Shell station") rarely starts with GPS, so these let assistance begin
  // without it.
  county: varchar("county", { length: 100 }),
  subCounty: varchar("subCounty", { length: 100 }),
  ward: varchar("ward", { length: 100 }),
  estate: varchar("estate", { length: 150 }),
  landmark: text("landmark"),
  road: text("road"),
  building: text("building"),
  floorRoom: text("floorRoom"),
  accessNotes: text("accessNotes"),
  locationConfidence: text("locationConfidence"), // "exact" | "approximate" | "described"
  locationSource: text("locationSource"), // "gps" | "manual" | "responder_confirmed"
  locationCapturedAt: timestamp("locationCapturedAt"),
  // Offline-first submission queue support (migration 0090): a client
  // retrying the same queued report (poor connectivity, uncertain whether
  // the first attempt reached the server) sends the same key and gets the
  // same incident back rather than creating a duplicate. Same shape as
  // institutional_reports.idempotencyKey (migration 0052).
  idempotencyKey: text("idempotencyKey"),
  description: text("description"),
  occurredAt: timestamp("occurredAt").defaultNow().notNull(),
  acknowledgedAt: timestamp("acknowledgedAt"),
  resolvedAt: timestamp("resolvedAt"),
  closedAt: timestamp("closedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type IncidentRow = typeof incidents.$inferSelect;
export type InsertIncident = typeof incidents.$inferInsert;

// ─── Emergency Architecture — IncidentSubject / IncidentDimension (migration 0041) ─
// Cardinality: incidents (1) -> incident_subjects (many) ->
// incident_dimensions (many) -> response_actions (many). incidents.scenarioId
// above is untouched -- still "what the citizen reported"; a scenario's own
// dimensionTypeId seeds a new incident's first dimension, so the simple
// single-dimension case stays a one-call flow through reportIncident.
export const incidentSubjects = pgTable("incident_subjects", {
  id: serial("id").primaryKey(),
  incidentId: integer("incidentId").notNull().references(() => incidents.id, { onDelete: "cascade" }),
  subjectType: text("subjectType").notNull(), // "individual" | "population" | "infrastructure"
  identificationStatus: text("identificationStatus").notNull().default("unidentified"), // "unidentified" | "partial" | "identified"
  displayLabel: text("displayLabel"),
  estimatedCount: integer("estimatedCount"),
  linkedUserId: integer("linkedUserId").references(() => users.id, { onDelete: "set null" }),
  notes: text("notes"),
  // Migration 0049: child status is cross-cutting, not confined to
  // missing_person_cases -- any subject, regardless of scenario or
  // dimension, can be flagged as a minor with a represented guardian. A
  // guardianUserId here grants the same incident-management standing as
  // an owner/admin/active responder (assertCanManageIncident, server/
  // routers/emergency.ts).
  isMinor: boolean("isMinor").notNull().default(false),
  guardianUserId: integer("guardianUserId").references(() => users.id, { onDelete: "set null" }),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type IncidentSubjectRow = typeof incidentSubjects.$inferSelect;
export type InsertIncidentSubject = typeof incidentSubjects.$inferInsert;

// A subject can hold multiple simultaneous dimensions (e.g. a stabbing
// victim: medical + criminal_security), each independently closable, each
// with its own severity and privacy classification. Deliberately no
// "required capabilities" join table -- inferred from dimensionTypeId's
// own key matching capabilities.domainGroup, not a second declaration
// mechanism. Deliberately no true per-responder-per-dimension visibility
// ACL yet -- privacyClassification is stored honestly; differential
// visibility across simultaneous responders is a distinct, larger
// authorization problem than the existing incident-level owner-or-admin
// gate, an explicit follow-up, not built here.
export const incidentDimensions = pgTable("incident_dimensions", {
  id: serial("id").primaryKey(),
  subjectId: integer("subjectId").notNull().references(() => incidentSubjects.id, { onDelete: "cascade" }),
  dimensionTypeId: integer("dimensionTypeId").notNull().references(() => emergencyDimensionTypes.id, { onDelete: "restrict" }),
  status: text("status").notNull().default("open"), // "open" | "in_progress" | "resolved" | "closed"
  severity: text("severity"), // "critical" | "high" | "moderate" | "low", nullable: unknown by default
  privacyClassification: text("privacyClassification").notNull().default("standard"), // "standard" | "sensitive" | "restricted"
  openedAt: timestamp("openedAt").defaultNow().notNull(),
  closedAt: timestamp("closedAt"),
  notes: text("notes"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type IncidentDimensionRow = typeof incidentDimensions.$inferSelect;
export type InsertIncidentDimension = typeof incidentDimensions.$inferInsert;

// ─── Emergency Architecture Phase 5 — ResponseAction (migration 0037, restructured 0041) ─
// Which organization, providing which capability, is responding to which
// incident DIMENSION (was: whole incident, until 0041 -- moved so that
// different dimensions of the same incident can have different responders,
// and so response data is dimension-scoped, not incident-scoped). Empty by
// design -- response actions are events, not vocabulary, so none are
// seeded. Whether the organization actually holds the claimed capability
// is an application-layer check against organization_capabilities (0034)
// at write time, not a database constraint here.
export const responseActions = pgTable("response_actions", {
  id: serial("id").primaryKey(),
  dimensionId: integer("dimensionId").notNull().references(() => incidentDimensions.id, { onDelete: "cascade" }),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "restrict" }),
  capabilityId: integer("capabilityId").notNull().references(() => capabilities.id, { onDelete: "restrict" }),
  status: text("status").notNull().default("assigned"), // "assigned" | "dispatched" | "on_scene" | "completed" | "cancelled" | "declined"
  assignedByUserId: integer("assignedByUserId").references(() => users.id, { onDelete: "set null" }),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  dispatchedAt: timestamp("dispatchedAt"),
  onSceneAt: timestamp("onSceneAt"),
  completedAt: timestamp("completedAt"),
  notes: text("notes"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type ResponseActionRow = typeof responseActions.$inferSelect;
export type InsertResponseAction = typeof responseActions.$inferInsert;

// ─── Emergency Architecture — Escalation (migration 0042) ───────────────────
// A first-class event scoped to an incident DIMENSION (0041), not the
// whole incident -- different dimensions of one incident escalate
// independently. Target is dual: targetOrganizationId when escalating to
// a real canonical organization, targetDescription (free text) when the
// authority doesn't have a canonical organizations row yet -- never
// fabricates one just to have something to point at. requiresAuthorization
// + authorizedByUserId/authorizedAt is the "cross-border escalation
// requires human authorization" rule, enforced at the application layer
// (server/routers/emergency.ts), not auto-detected from jurisdiction data.
export const escalations = pgTable("escalations", {
  id: serial("id").primaryKey(),
  dimensionId: integer("dimensionId").notNull().references(() => incidentDimensions.id, { onDelete: "cascade" }),
  triggeredByUserId: integer("triggeredByUserId").references(() => users.id, { onDelete: "set null" }),
  trigger: text("trigger").notNull(), // "severity_increase" | "responder_unavailable" | "capability_insufficient" | "response_timeout" | "jurisdiction_change" | "manual"
  reason: text("reason"),
  targetOrganizationId: integer("targetOrganizationId").references(() => organizations.id, { onDelete: "set null" }),
  targetDescription: text("targetDescription"),
  requiresAuthorization: boolean("requiresAuthorization").notNull().default(false),
  authorizedByUserId: integer("authorizedByUserId").references(() => users.id, { onDelete: "set null" }),
  authorizedAt: timestamp("authorizedAt"),
  status: text("status").notNull().default("pending"), // "pending" | "acknowledged" | "actioned" | "declined" | "expired"
  acknowledgedAt: timestamp("acknowledgedAt"),
  outcome: text("outcome"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type EscalationRow = typeof escalations.$inferSelect;
export type InsertEscalation = typeof escalations.$inferInsert;

// ─── Emergency Architecture — Handover (migration 0089) ─────────────────────
// Transfer of responsibility from one organization to another, or to a
// hospital/facility -- Section 9's own explicit requirement, previously
// nowhere in this codebase. Dimension-scoped, same Architecture Decision
// Gate pattern as escalations. Receiving party is deliberately dual
// (toOrganizationId nullable + toDescription free text), same discipline
// as escalations' targetOrganizationId/targetDescription: never fabricate
// an organization row just to have something to point at.
export const handovers = pgTable("handovers", {
  id: serial("id").primaryKey(),
  dimensionId: integer("dimensionId").notNull().references(() => incidentDimensions.id, { onDelete: "cascade" }),
  fromOrganizationId: integer("fromOrganizationId").references(() => organizations.id, { onDelete: "set null" }),
  fromResponseActionId: integer("fromResponseActionId").references(() => responseActions.id, { onDelete: "set null" }),
  toOrganizationId: integer("toOrganizationId").references(() => organizations.id, { onDelete: "set null" }),
  toDescription: text("toDescription"),
  handoverType: text("handoverType").notNull().default("other"), // "responder_to_responder" | "responder_to_facility" | "responder_to_family" | "other"
  initiatedByUserId: integer("initiatedByUserId").references(() => users.id, { onDelete: "set null" }),
  initiatedAt: timestamp("initiatedAt").defaultNow().notNull(),
  status: text("status").notNull().default("initiated"), // "initiated" | "acknowledged" | "disputed"
  acknowledgedByUserId: integer("acknowledgedByUserId").references(() => users.id, { onDelete: "set null" }),
  acknowledgedAt: timestamp("acknowledgedAt"),
  notes: text("notes"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type HandoverRow = typeof handovers.$inferSelect;
export type InsertHandover = typeof handovers.$inferInsert;

// ─── Emergency Architecture — Institutional Reporting & Reference Layer
// (migration 0052) ───────────────────────────────────────────────────────
// Belongs to a specific incidentDimension, never to the whole incident --
// see migration 0052's own header comment for the sourced Kenyan-OB
// investigation and the reasoning for collapsing the originally-sketched
// PoliceReport/OBRegistration/OBReference concepts into these two tables.
// Police OB is the first real specialization (institutionType = 'police');
// hospital/child-protection/gbv/fire-rescue/disaster-authority
// specializations reuse this same shape without a schema change.
export const institutionalReports = pgTable("institutional_reports", {
  id: serial("id").primaryKey(),
  dimensionId: integer("dimensionId").notNull().references(() => incidentDimensions.id, { onDelete: "cascade" }),
  institutionType: text("institutionType").notNull(), // "police" | future: "hospital" | "child_protection" | "gbv_referral" | "fire_rescue" | "disaster_authority"
  targetInstitutionName: text("targetInstitutionName"),
  targetJurisdiction: text("targetJurisdiction"),
  routingReason: text("routingReason"),
  routingConfidence: text("routingConfidence").notNull().default("unknown"), // "confirmed" | "estimated" | "unknown"
  eligibilityStatus: text("eligibilityStatus").notNull().default("not_required"), // "not_required" | "recommended" | "requested"
  status: text("status").notNull().default("draft"), // "draft" | "offline_pending" | "submitted" | "acknowledged" | "registered" | "rejected" | "transferred" | "closed"
  reportPackage: json("reportPackage").notNull().default({}),
  adapterName: text("adapterName").notNull(), // "SIMULATED_POLICE" | future: "NPS"
  submittedByUserId: integer("submittedByUserId").references(() => users.id, { onDelete: "set null" }),
  submittedAt: timestamp("submittedAt"),
  acknowledgedAt: timestamp("acknowledgedAt"),
  closedAt: timestamp("closedAt"),
  rejectionReason: text("rejectionReason"),
  retryCount: integer("retryCount").notNull().default(0),
  idempotencyKey: text("idempotencyKey"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type InstitutionalReportRow = typeof institutionalReports.$inferSelect;
export type InsertInstitutionalReport = typeof institutionalReports.$inferInsert;

// Generalizes "OBReference": any institution's returned reference (a police
// OB number, a hospital admission reference, a later court case reference)
// is this same shape. isOfficial/environment/authority are deliberately
// redundant with each other -- no single dropped field could ever let a
// simulated reference silently read as an official one.
export const externalReferences = pgTable("external_references", {
  id: serial("id").primaryKey(),
  institutionalReportId: integer("institutionalReportId").notNull().references(() => institutionalReports.id, { onDelete: "cascade" }),
  authority: text("authority").notNull(), // "HAKI_POLICE_SIMULATOR" | future: "NPS"
  referenceType: text("referenceType").notNull(), // "OB_NUMBER" | "ADMISSION_REFERENCE" | "CASE_REFERENCE"
  referenceValue: text("referenceValue").notNull(),
  isOfficial: boolean("isOfficial").notNull().default(false),
  environment: text("environment").notNull().default("simulation"), // "simulation" | "production"
  issuedAt: timestamp("issuedAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
  provenance: text("provenance"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type ExternalReferenceRow = typeof externalReferences.$inferSelect;
export type InsertExternalReference = typeof externalReferences.$inferInsert;

// ─── Emergency Architecture — Pathway / Protocol / Checklist / Question
// layer (migration 0055) ─────────────────────────────────────────────────
// See EMERGENCY_ARCHITECTURE_DESIGN_GATE.md and the migration's own header
// comment for the full reasoning. pathwayInstances is keyed to
// incidentDimensions.id, never incidents.id -- the same "no single cursor
// for the whole incident" rule institutionalReports already follows one
// layer up, extended here so multiple pathways can run in parallel across
// an incident's dimensions.
export const responseRequirements = pgTable("response_requirements", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  dimensionTypeId: integer("dimensionTypeId").references(() => emergencyDimensionTypes.id, { onDelete: "set null" }),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type ResponseRequirementRow = typeof responseRequirements.$inferSelect;
export type InsertResponseRequirement = typeof responseRequirements.$inferInsert;

export const pathways = pgTable("pathways", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  domainGroup: varchar("domainGroup", { length: 64 }).notNull().default("general"),
  isActive: boolean("isActive").notNull().default(true),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type PathwayRow = typeof pathways.$inferSelect;
export type InsertPathway = typeof pathways.$inferInsert;

export const protocols = pgTable("protocols", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  category: text("category").notNull().default("first_aid"), // "first_aid" | "safety" | "other"
  // Ordered step array as JSON -- always read/rendered together as one
  // unit, matching institutionalReports.reportPackage's own precedent.
  stepsJson: json("stepsJson").notNull().default([]),
  sourceName: text("sourceName"),
  sourceUrl: text("sourceUrl"),
  isActive: boolean("isActive").notNull().default(true),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type ProtocolRow = typeof protocols.$inferSelect;
export type InsertProtocol = typeof protocols.$inferInsert;

export const checklists = pgTable("checklists", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  isActive: boolean("isActive").notNull().default(true),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type ChecklistRow = typeof checklists.$inferSelect;
export type InsertChecklist = typeof checklists.$inferInsert;

export const checklistItems = pgTable("checklist_items", {
  id: serial("id").primaryKey(),
  checklistId: integer("checklistId").notNull().references(() => checklists.id, { onDelete: "cascade" }),
  key: varchar("key", { length: 64 }).notNull(),
  label: text("label").notNull(),
  itemType: text("itemType").notNull().default("text"), // "text" | "boolean" | "photo" | "document" | "location"
  isRequired: boolean("isRequired").notNull().default(true),
  sequenceOrder: integer("sequenceOrder").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type ChecklistItemRow = typeof checklistItems.$inferSelect;
export type InsertChecklistItem = typeof checklistItems.$inferInsert;

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  label: text("label").notNull(),
  answerType: text("answerType").notNull().default("boolean"), // "boolean" | "text" | "choice" | "number"
  choices: json("choices"),
  isRequired: boolean("isRequired").notNull().default(true),
  sensitivity: text("sensitivity").notNull().default("standard"), // "standard" | "sensitive"
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type QuestionRow = typeof questions.$inferSelect;
export type InsertQuestion = typeof questions.$inferInsert;

// Branching graph shape mirrors journeyNodes' own proven nextNodeIds
// pattern (isBranchPoint/branchCondition/nextStageIds), not a new
// invention -- see the migration header for why the literal table isn't
// reused (single-cursor activeJourneys is the wrong runtime shape here).
export const pathwayStages = pgTable("pathway_stages", {
  id: serial("id").primaryKey(),
  pathwayId: integer("pathwayId").notNull().references(() => pathways.id, { onDelete: "cascade" }),
  key: varchar("key", { length: 64 }).notNull(),
  label: text("label").notNull(),
  description: text("description"),
  sequenceOrder: integer("sequenceOrder").notNull().default(0),
  isBranchPoint: boolean("isBranchPoint").notNull().default(false),
  branchCondition: text("branchCondition"), // key=value, parsed by server/pathwayEngine/evaluateCondition.ts
  nextStageIds: json("nextStageIds").notNull().default([]),
  protocolId: integer("protocolId").references(() => protocols.id, { onDelete: "set null" }),
  checklistId: integer("checklistId").references(() => checklists.id, { onDelete: "set null" }),
  questionId: integer("questionId").references(() => questions.id, { onDelete: "set null" }),
  requiresResponderAction: boolean("requiresResponderAction").notNull().default(false),
  isOptional: boolean("isOptional").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type PathwayStageRow = typeof pathwayStages.$inferSelect;
export type InsertPathwayStage = typeof pathwayStages.$inferInsert;

// The many-to-many junction that replaces "one workflow per emergency
// type." dimensionTypeId is the PRIMARY binding key (not scenarioId) --
// a dimension can be seeded from an incident's scenario OR added later via
// addDimension, and only dimensionTypeId is guaranteed present either way.
export const pathwayBindings = pgTable("pathway_bindings", {
  id: serial("id").primaryKey(),
  dimensionTypeId: integer("dimensionTypeId").notNull().references(() => emergencyDimensionTypes.id, { onDelete: "cascade" }),
  scenarioId: integer("scenarioId").references(() => emergencyScenarios.id, { onDelete: "cascade" }),
  requirementId: integer("requirementId").references(() => responseRequirements.id, { onDelete: "set null" }),
  pathwayId: integer("pathwayId").notNull().references(() => pathways.id, { onDelete: "cascade" }),
  activationType: text("activationType").notNull().default("required"), // "required" | "optional" | "conditional"
  activationCondition: text("activationCondition"),
  sequenceOrder: integer("sequenceOrder"),
  parallelGroup: text("parallelGroup"),
  severityThreshold: text("severityThreshold"),
  subjectScope: text("subjectScope").notNull().default("subject"), // "subject" | "incident"
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type PathwayBindingRow = typeof pathwayBindings.$inferSelect;
export type InsertPathwayBinding = typeof pathwayBindings.$inferInsert;

// DEPRECATED, unused: `grep -r escalationPolicies server/` returns zero
// results. The real, in-use escalation-trigger mechanism is the code-level
// ESCALATION_TRIGGER_RULES (server/pathwayEngine/escalationRules.ts, 29
// rules mapping critical-question answers to an EscalationTrigger via
// getEscalationRecommendation) -- built instead of this table, which was
// never cleaned up. Left in place rather than dropped: it's inert and
// harmless, and dropping a production table is a bigger, riskier change
// than this comment warrants.
export const escalationPolicies = pgTable("escalation_policies", {
  id: serial("id").primaryKey(),
  trigger: text("trigger").notNull().unique(), // matches escalations.trigger's own documented enum
  label: text("label").notNull(),
  description: text("description"),
  defaultRequiresAuthorization: boolean("defaultRequiresAuthorization").notNull().default(false),
  autoEscalateAfterMinutes: integer("autoEscalateAfterMinutes"),
  targetInstitutionType: text("targetInstitutionType"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type EscalationPolicyRow = typeof escalationPolicies.$inferSelect;
export type InsertEscalationPolicy = typeof escalationPolicies.$inferInsert;

// ── Runtime ────────────────────────────────────────────────────────────
export const pathwayInstances = pgTable("pathway_instances", {
  id: serial("id").primaryKey(),
  dimensionId: integer("dimensionId").notNull().references(() => incidentDimensions.id, { onDelete: "cascade" }),
  pathwayId: integer("pathwayId").notNull().references(() => pathways.id, { onDelete: "restrict" }),
  bindingId: integer("bindingId").references(() => pathwayBindings.id, { onDelete: "set null" }),
  status: text("status").notNull().default("active"), // "active" | "blocked" | "completed" | "skipped" | "failed" | "closed"
  currentStageId: integer("currentStageId").references(() => pathwayStages.id, { onDelete: "set null" }),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
  closedAt: timestamp("closedAt"),
  notes: text("notes"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type PathwayInstanceRow = typeof pathwayInstances.$inferSelect;
export type InsertPathwayInstance = typeof pathwayInstances.$inferInsert;

export const stageInstances = pgTable("stage_instances", {
  id: serial("id").primaryKey(),
  pathwayInstanceId: integer("pathwayInstanceId").notNull().references(() => pathwayInstances.id, { onDelete: "cascade" }),
  stageId: integer("stageId").notNull().references(() => pathwayStages.id, { onDelete: "restrict" }),
  status: text("status").notNull().default("pending"), // "pending" | "active" | "blocked" | "completed" | "skipped" | "failed" | "waiting_external"
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  blockedReason: text("blockedReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type StageInstanceRow = typeof stageInstances.$inferSelect;
export type InsertStageInstance = typeof stageInstances.$inferInsert;

export const checklistExecutions = pgTable("checklist_executions", {
  id: serial("id").primaryKey(),
  stageInstanceId: integer("stageInstanceId").notNull().references(() => stageInstances.id, { onDelete: "cascade" }),
  checklistId: integer("checklistId").notNull().references(() => checklists.id, { onDelete: "restrict" }),
  itemCompletions: json("itemCompletions").notNull().default({}),
  status: text("status").notNull().default("in_progress"), // "in_progress" | "completed"
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type ChecklistExecutionRow = typeof checklistExecutions.$inferSelect;
export type InsertChecklistExecution = typeof checklistExecutions.$inferInsert;

export const questionAnswers = pgTable("question_answers", {
  id: serial("id").primaryKey(),
  dimensionId: integer("dimensionId").notNull().references(() => incidentDimensions.id, { onDelete: "cascade" }),
  questionId: integer("questionId").notNull().references(() => questions.id, { onDelete: "restrict" }),
  answeredByUserId: integer("answeredByUserId").references(() => users.id, { onDelete: "set null" }),
  answerValue: text("answerValue").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type QuestionAnswerRow = typeof questionAnswers.$inferSelect;
export type InsertQuestionAnswer = typeof questionAnswers.$inferInsert;

// Named emergency_audit_events, not audit_events: production already has
// an unrelated, platform-owned "audit_events" table (uuid keys,
// snake_case columns, confirmed via information_schema, not assumed) --
// same collision-avoidance reasoning migration 0055 documents at the SQL
// level. Also matches this file's own established convention of
// domain-scoped audit tables (workspaceAuditEvents, consultationAuditEvents
// above) rather than one universal table.
export const emergencyAuditEvents = pgTable("emergency_audit_events", {
  id: serial("id").primaryKey(),
  entityType: text("entityType").notNull(),
  entityId: integer("entityId").notNull(),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  eventType: text("eventType").notNull(),
  description: text("description"),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type EmergencyAuditEventRow = typeof emergencyAuditEvents.$inferSelect;
export type InsertEmergencyAuditEvent = typeof emergencyAuditEvents.$inferInsert;

// ─── Emergency Architecture — Public Alerts (migration 0046) ────────────────
// A deliberately curated, human-approved DERIVATIVE of an incident, never
// a live read-through of it -- title/message/generalArea are written by
// hand by whoever drafts the alert, not auto-derived from
// incidents/incident_subjects/incident_dimensions. No latitude/longitude
// column exists here, by design: unsafe precise-location information must
// never be exposed publicly, so this table is structurally incapable of
// holding it. Publishing requires an expiresAt, enforced at the
// application layer (server/routers/emergency.ts) -- an alert with no
// expiry can never go out. Only publicAlerts.list/get (public, narrow
// field selection) are meant to ever be citizen-visible; every other
// Emergency query in this file stays owner/admin/responder-gated.
export const publicAlerts = pgTable("public_alerts", {
  id: serial("id").primaryKey(),
  incidentId: integer("incidentId").notNull().references(() => incidents.id, { onDelete: "cascade" }),
  dimensionId: integer("dimensionId").references(() => incidentDimensions.id, { onDelete: "set null" }),
  dimensionTypeId: integer("dimensionTypeId").references(() => emergencyDimensionTypes.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  generalArea: text("generalArea"),
  status: text("status").notNull().default("draft"), // "draft" | "published" | "revoked"
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  approvedByUserId: integer("approvedByUserId").references(() => users.id, { onDelete: "set null" }),
  approvedAt: timestamp("approvedAt"),
  publishedAt: timestamp("publishedAt"),
  expiresAt: timestamp("expiresAt"),
  revokedByUserId: integer("revokedByUserId").references(() => users.id, { onDelete: "set null" }),
  revokedAt: timestamp("revokedAt"),
  revocationReason: text("revocationReason"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type PublicAlertRow = typeof publicAlerts.$inferSelect;
export type InsertPublicAlert = typeof publicAlerts.$inferInsert;

// ─── Emergency Architecture — Communication (migration 0047) ────────────────
// This codebase has no real SMS/WhatsApp/voice provider integrated. The
// honest response is a state machine that structurally cannot lie:
// nothing here or in server/routers/emergency.ts auto-advances a
// communication past "queued" -- moving to "sent"/"delivered" requires an
// explicit action carrying a non-null providerReference, standing in for
// a real provider webhook that doesn't exist yet, never simulating one.
// responseActionId is a nullable, non-synced reference -- communication
// status is deliberately kept separate from response-action acceptance.
// acknowledgedByUserId/acknowledgedAt are separate from deliveredAt --
// dashboard acknowledgement is a distinct human action, never implied by
// delivery alone. fallbackForId is a nullable self-reference recording an
// explicit fallback attempt, not a live-computed relationship.
export const communications = pgTable("communications", {
  id: serial("id").primaryKey(),
  incidentId: integer("incidentId").notNull().references(() => incidents.id, { onDelete: "cascade" }),
  dimensionId: integer("dimensionId").references(() => incidentDimensions.id, { onDelete: "set null" }),
  responseActionId: integer("responseActionId").references(() => responseActions.id, { onDelete: "set null" }),
  channel: text("channel").notNull(), // "sms" | "whatsapp" | "voice" | "push" | "email"
  recipientType: text("recipientType").notNull(), // "citizen" | "organization"
  recipientUserId: integer("recipientUserId").references(() => users.id, { onDelete: "set null" }),
  recipientOrganizationId: integer("recipientOrganizationId").references(() => organizations.id, { onDelete: "set null" }),
  messageContent: text("messageContent").notNull(),
  status: text("status").notNull().default("created"), // "created" | "queued" | "sent" | "delivered" | "acknowledged" | "failed" | "expired"
  providerReference: text("providerReference"),
  queuedAt: timestamp("queuedAt"),
  sentAt: timestamp("sentAt"),
  deliveredAt: timestamp("deliveredAt"),
  acknowledgedByUserId: integer("acknowledgedByUserId").references(() => users.id, { onDelete: "set null" }),
  acknowledgedAt: timestamp("acknowledgedAt"),
  failedAt: timestamp("failedAt"),
  failureReason: text("failureReason"),
  retryCount: integer("retryCount").notNull().default(0),
  fallbackForId: integer("fallbackForId").references((): AnyPgColumn => communications.id, { onDelete: "set null" }),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type CommunicationRow = typeof communications.$inferSelect;
export type InsertCommunication = typeof communications.$inferInsert;

// ─── Emergency Architecture — Missing Persons (migration 0048) ──────────────
// A missing_person_case (identity known, whereabouts not) and a
// found_person_case (person present, identity uncertain) are mirror
// concepts related only via candidate matches. Both reference an existing
// incident_subjects row -- a further-specialized record about a subject
// that already exists in the incident model, not a parallel person-
// tracking system. Missing-person cases are never directly exposed to
// public search -- any public-facing derivative goes through publicAlerts
// (0044), same as every other Emergency public-facing surface.
export const missingPersonCases = pgTable("missing_person_cases", {
  id: serial("id").primaryKey(),
  incidentSubjectId: integer("incidentSubjectId").notNull().references(() => incidentSubjects.id, { onDelete: "cascade" }),
  reportedByUserId: integer("reportedByUserId").references(() => users.id, { onDelete: "set null" }),
  fullName: text("fullName"),
  description: text("description"),
  lastSeenDescription: text("lastSeenDescription"),
  lastSeenAt: timestamp("lastSeenAt"),
  isMinor: boolean("isMinor").notNull().default(false),
  guardianUserId: integer("guardianUserId").references(() => users.id, { onDelete: "set null" }),
  status: text("status").notNull().default("open"), // "open" | "candidate_matched" | "reunified" | "closed" | "merged"
  mergedIntoId: integer("mergedIntoId").references((): AnyPgColumn => missingPersonCases.id, { onDelete: "set null" }),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type MissingPersonCaseRow = typeof missingPersonCases.$inferSelect;
export type InsertMissingPersonCase = typeof missingPersonCases.$inferInsert;

export const foundPersonCases = pgTable("found_person_cases", {
  id: serial("id").primaryKey(),
  incidentSubjectId: integer("incidentSubjectId").notNull().references(() => incidentSubjects.id, { onDelete: "cascade" }),
  foundByUserId: integer("foundByUserId").references(() => users.id, { onDelete: "set null" }),
  description: text("description"),
  foundLocationDescription: text("foundLocationDescription"),
  foundAt: timestamp("foundAt"),
  isMinor: boolean("isMinor").notNull().default(false),
  status: text("status").notNull().default("open"), // "open" | "candidate_matched" | "reunified" | "closed" | "merged"
  mergedIntoId: integer("mergedIntoId").references((): AnyPgColumn => foundPersonCases.id, { onDelete: "set null" }),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type FoundPersonCaseRow = typeof foundPersonCases.$inferSelect;
export type InsertFoundPersonCase = typeof foundPersonCases.$inferInsert;

// No algorithmic scoring column and no automatic-match mechanism of any
// kind -- this codebase has no face-matching or identity-resolution
// capability. Every row is created by a human explicitly naming both
// cases (server/routers/emergency.ts), reviewed by a human, and a
// rejected match is never deleted -- retained for audit by design (no
// delete procedure exists for this table).
export const missingPersonCandidateMatches = pgTable("missing_person_candidate_matches", {
  id: serial("id").primaryKey(),
  missingPersonCaseId: integer("missingPersonCaseId").notNull().references(() => missingPersonCases.id, { onDelete: "cascade" }),
  foundPersonCaseId: integer("foundPersonCaseId").notNull().references(() => foundPersonCases.id, { onDelete: "cascade" }),
  suggestedByUserId: integer("suggestedByUserId").references(() => users.id, { onDelete: "set null" }),
  matchNotes: text("matchNotes"),
  status: text("status").notNull().default("pending"), // "pending" | "confirmed" | "rejected"
  reviewedByUserId: integer("reviewedByUserId").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewedAt"),
  rejectionReason: text("rejectionReason"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type MissingPersonCandidateMatchRow = typeof missingPersonCandidateMatches.$inferSelect;
export type InsertMissingPersonCandidateMatch = typeof missingPersonCandidateMatches.$inferInsert;

// verifiedByUserId is NOT NULL with ON DELETE RESTRICT -- a reunification
// without a real, permanently-attributable human verifier cannot exist in
// this schema. guardianVerifiedByUserId is nullable but is enforced as
// required at the application layer specifically when the missing-person
// case isMinor -- guardian verification exists where required, not
// unconditionally.
export const reunifications = pgTable("reunifications", {
  id: serial("id").primaryKey(),
  missingPersonCaseId: integer("missingPersonCaseId").notNull().references(() => missingPersonCases.id, { onDelete: "cascade" }),
  foundPersonCaseId: integer("foundPersonCaseId").notNull().references(() => foundPersonCases.id, { onDelete: "cascade" }),
  candidateMatchId: integer("candidateMatchId").references(() => missingPersonCandidateMatches.id, { onDelete: "set null" }),
  verifiedByUserId: integer("verifiedByUserId").notNull().references(() => users.id, { onDelete: "restrict" }),
  guardianVerifiedByUserId: integer("guardianVerifiedByUserId").references(() => users.id, { onDelete: "set null" }),
  reunifiedAt: timestamp("reunifiedAt").defaultNow().notNull(),
  notes: text("notes"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
export type ReunificationRow = typeof reunifications.$inferSelect;
export type InsertReunification = typeof reunifications.$inferInsert;

// ─── Emergency Architecture — Serviceability (migration 0050) ───────────────
// An organization's own self-reported operational/capacity status -- a
// real, legitimate signal distinct from a live sensor feed, which does
// not exist anywhere in this platform. One current-status row per
// organization (UNIQUE), not an append-only log -- updatedAt is the
// freshness signal. Distance/travel-time ranking is application-layer
// logic (server/routers/emergency.ts, rankRespondersForDimension) that
// reads real coordinates when they exist and honestly reports "unknown"
// when they don't, rather than a stored, simulated number.
export const organizationOperationalStatus = pgTable("organization_operational_status", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("unknown"), // "open" | "closed" | "limited" | "unknown"
  capacityStatus: text("capacityStatus").notNull().default("unknown"), // "available" | "limited" | "full" | "unknown"
  sourceName: text("sourceName"),
  updatedByUserId: integer("updatedByUserId").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow(),
});
export type OrganizationOperationalStatusRow = typeof organizationOperationalStatus.$inferSelect;
export type InsertOrganizationOperationalStatus = typeof organizationOperationalStatus.$inferInsert;

// ─── Organization Sector Taxonomy ────────────────────────────────────────────
// Directory forensic investigation, category-normalization follow-up:
// business_profiles.category/subcategory (below) are free text -- live data
// held 58 distinct category strings and 357 distinct category+subcategory
// pairs, with real near-duplicate fragmentation (a batch of ~40 water-sector
// profiles each carrying a bespoke one-off category string). taxonomy_categories
// was investigated and found to be a DIFFERENT domain (citizen situations/
// journeys -- "emergency-fire", "housing-land" -- consumed by situation.ts/
// emergency.ts/udre.ts), not organization sectors, so normalizing against it
// would have corrupted an unrelated taxonomy. This table is seeded 1:1 from
// the real, live category/subcategory values (nothing invented) so every
// organization gets a stable, deduplicatable identity; isCurated marks the
// subset that also matches a real, editorially-defined ECOSYSTEMS entry in
// client/src/lib/ecosystemIntelligence.ts. Entries with isCurated=false are
// real but not yet editorially reviewed/consolidated -- candidates for
// future manual taxonomy curation, never silently merged by guesswork.
export const organizationSectorTaxonomy = pgTable("organization_sector_taxonomy", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  parentSlug: varchar("parentSlug", { length: 160 }), // NULL = top-level sector
  label: varchar("label", { length: 255 }).notNull(),
  jurisdiction: varchar("jurisdiction", { length: 8 }).notNull().default("KE"),
  isCurated: boolean("isCurated").notNull().default(false),
  // Canonical Organization Taxonomy (Sector -> Industry -> Sub-industry ->
  // Specialization): parentSlug is still the real hierarchy pointer (it
  // already IS the parent_id design, just slug-keyed) -- level is a cache
  // for fast "give me all sector-level nodes" queries, not a constraint.
  level: integer("level").notNull().default(0), // 0=Sector, 1=Industry, 2=Sub-industry, 3=Specialization
  description: text("description"),
  isActive: boolean("isActive").notNull().default(true),
  sortOrder: integer("sortOrder").notNull().default(0),
  isLeaf: boolean("isLeaf").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type OrganizationSectorTaxonomyRow = typeof organizationSectorTaxonomy.$inferSelect;
export type InsertOrganizationSectorTaxonomy = typeof organizationSectorTaxonomy.$inferInsert;

// ─── Verified Business Directory ─────────────────────────────────────────────
export const businessProfiles = pgTable("business_profiles", {
  id: serial("id").primaryKey(),
  // Foundational Remediation Phase 5 / ADR-001, tightened by the Canonical
  // Organization Architecture (migration 0071): every business_profiles row
  // must reference a real canonical organization -- NOT NULL since 0071.
  // Supersedes the ckmOrganisationId lateral bridge further below (migration
  // 0018, never applied). ON DELETE CASCADE since migration 0074 -- SET NULL
  // is impossible once the column is NOT NULL (a real bug in 0071, caught
  // when a test tried to hard-delete an organizations row and Postgres
  // correctly refused); organizations are never hard-deleted in production
  // (see the status='merged' soft-delete convention), but a controlled
  // hard-delete path (test cleanup, a future admin purge tool) must not
  // error, and CASCADE is the only coherent choice once this column can't
  // be null. Migration 0029's uniqueness constraint (at most one
  // business_profiles row per canonical organization) stays as-is.
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  tradingName: varchar("tradingName", { length: 255 }),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  logoUrl: varchar("logoUrl", { length: 512 }),
  industry: varchar("industry", { length: 128 }),
  category: varchar("category", { length: 128 }).notNull(),
  subcategory: varchar("subcategory", { length: 128 }),
  // Normalized bridge to organizationSectorTaxonomy above -- nullable,
  // additive. category/subcategory (free text, just above) remain the
  // display/back-compat source of truth and every existing filter/query
  // continues to read them unchanged; these are populated by a one-time
  // backfill matching the free text to its canonical taxonomy row.
  sectorCategoryId: integer("sectorCategoryId").references(() => organizationSectorTaxonomy.id, { onDelete: "set null" }),
  sectorSubcategoryId: integer("sectorSubcategoryId").references(() => organizationSectorTaxonomy.id, { onDelete: "set null" }),
  // Canonical Organization Taxonomy: the new single-FK-to-deepest-node
  // field going forward (ancestors derived via parentSlug walk-up), sitting
  // alongside the legacy 2-slot sectorCategoryId/sectorSubcategoryId pair
  // above, which stays exactly as-is for its existing 2-level consumers.
  sectorTaxonomyId: integer("sectorTaxonomyId").references(() => organizationSectorTaxonomy.id, { onDelete: "set null" }),
  // Organization Intelligence taxonomy/attribute-separation fix: these were
  // previously encoded as fake "NSE Listed — X" / "BRS Company — X" sibling
  // subcategory labels across 8+ sectors, duplicating the real type
  // classification (e.g. "Insurance") instead of sitting alongside it as a
  // real, filterable attribute.
  nseListed: boolean("nseListed").notNull().default(false),
  brsRegistered: boolean("brsRegistered").notNull().default(false),
  // Organization Intelligence taxonomy fix, round 2: a real dimension
  // distinct from subcategory (domain/specialty) -- the organization's
  // institutional/organizational type (e.g. "State Corporation", "Ministry",
  // "Regulatory Authority", "SACCO", "Public Hospital"). Previously
  // concatenated into subcategory as a fake "Type — Domain" label across
  // 28+ distinct type families and ~400 organizations.
  institutionType: varchar("institutionType", { length: 128 }),
  // Gate 12 fix (Universal Organization Intelligence audit): category/
  // subcategory/industry above remain the organization's PRIMARY
  // classification (unchanged). This additive column represents which
  // OTHER ecosystem keys (from client/src/lib/ecosystemIntelligence.ts's
  // ECOSYSTEMS) the same organization also genuinely operates in — e.g. a
  // financial group whose primary category is "Technology" but that also
  // offers insurance and asset management — without a second organization
  // row and without touching the primary fields anything else already reads.
  secondaryIndustries: json("secondaryIndustries"), // string[] of ecosystem keys
  area: varchar("area", { length: 128 }).notNull(),
  county: varchar("county", { length: 128 }),
  town: varchar("town", { length: 128 }),
  physicalAddress: text("physicalAddress"),
  googleMapsUrl: varchar("googleMapsUrl", { length: 512 }),
  description: text("description"),
  yearEstablished: integer("yearEstablished"),
  ownership: varchar("ownership", { length: 128 }),
  companySize: varchar("companySize", { length: 128 }),
  registrationStatus: varchar("registrationStatus", { length: 128 }),
  verificationStatus: varchar("verificationStatus", { length: 64 }).notNull().default("unverified"), // "verified" | "pending" | "unverified"

  // Contacts & Social
  contactEmail: varchar("contactEmail", { length: 320 }),
  contactPhone: varchar("contactPhone", { length: 64 }),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  socialLinks: json("socialLinks"), // { twitter, linkedin, facebook, instagram, whatsapp }
  contactVerification: json("contactVerification"), // { phone, email, whatsapp, website, lastVerifiedAt, sourceUrl, notes }

  // Services, Products & Brands
  servicesOffered: json("servicesOffered"), // string[]
  productsOffered: json("productsOffered"), // string[]
  brandsCarried: json("brandsCarried"), // string[]
  specializations: json("specializations"), // string[]
  pricingInfo: text("pricingInfo"),

  // Business Details & Logistics
  operatingHours: varchar("operatingHours", { length: 255 }),
  deliveryOptions: json("deliveryOptions"), // string[]
  paymentMethods: json("paymentMethods"), // string[]
  accessibilityInfo: text("accessibilityInfo"),
  languagesSpoken: json("languagesSpoken"), // string[]

  // Branches & Coverage
  headquarters: text("headquarters"),
  branchLocations: json("branchLocations"), // { name, address, town, phone }[]
  serviceCoverageAreas: json("serviceCoverageAreas"), // string[]

  // Trust & Credentials
  licenses: json("licenses"), // string[] or { title, number, issuer }[]
  certifications: json("certifications"), // string[]
  accreditations: json("accreditations"), // string[]
  awards: json("awards"), // string[]
  memberships: json("memberships"), // string[]

  // ─── 360° Organization Intelligence Layer Fields ───
  coverImageUrl: varchar("coverImageUrl", { length: 512 }),
  primaryColor: varchar("primaryColor", { length: 32 }).default("#0f172a"),
  secondaryColor: varchar("secondaryColor", { length: 32 }).default("#1e293b"),
  accentColor: varchar("accentColor", { length: 32 }).default("#f59e0b"),
  acronym: varchar("acronym", { length: 64 }),
  alternativeNames: json("alternativeNames"), // string[]
  missionVision: text("missionVision"),
  organizationType: varchar("organizationType", { length: 128 }), // "Government" | "Private" | "NGO" | "State-Owned Enterprise" | "Cooperative" | "Public Listed"
  legalStatus: varchar("legalStatus", { length: 128 }),
  country: varchar("country", { length: 128 }).default("Kenya"),
  region: varchar("region", { length: 128 }),
  // Gate 5 fix (Universal Organization Intelligence audit): "Kenya-first,
  // not Kenya-hardcoded" — Kenya remains the default (KES), but every
  // organization's own currency is now a real, overridable field instead
  // of a currency symbol baked into the UI. See InstitutionCard.tsx's
  // pre-existing `f.currency ?? "KES"` for the established pattern this
  // mirrors.
  currency: varchar("currency", { length: 8 }).default("KES"),
  solutionsOffered: json("solutionsOffered"), // string[]
  industriesServed: json("industriesServed"), // string[]
  customerGroupsServed: json("customerGroupsServed"), // string[]
  appointmentRequirements: varchar("appointmentRequirements", { length: 255 }),
  responseChannels: json("responseChannels"), // string[]
  digitalChannels: json("digitalChannels"), // string[]
  officialWebsiteVerification: varchar("officialWebsiteVerification", { length: 255 }),
  complianceInfo: text("complianceInfo"),
  trustBadges: json("trustBadges"), // string[]
  cxMetrics: json("cxMetrics"), // { issueResolutionRate, avgResponseSpeed, serviceClarityScore, staffHelpfulnessScore, easeOfAccessScore, digitalAvailabilityScore, avgVisitsRequired, unexpectedRequirementsRate, csatScore, reliabilityScore, accessibilityScore, experienceScore }
  performanceMetrics: json("performanceMetrics"), // { avgResponseTime, avgProcessingTime, resolutionRate, reliabilityScore, transparencyScore, digitalMaturity, serviceQualityScore, demandTrends, peakUsageTimes }
  relationships: json("relationships"), // { targetOrgName: string, relationshipType: string, notes?: string }[]
  industryPosition: varchar("industryPosition", { length: 255 }),
  marketsServed: json("marketsServed"), // string[]
  distributionNetwork: text("distributionNetwork"),
  exportMarkets: json("exportMarkets"), // string[]
  procurementEligibility: text("procurementEligibility"),

  // FAQs & Ratings
  faqs: json("faqs"), // { question, answer }[]
  rating: real("rating").default(0),
  reviewCount: integer("reviewCount").default(0),

  // Claim
  claimedByUserId: integer("claimedByUserId"),
  claimStatus: text("claimStatus").notNull().default("unclaimed"), // "unclaimed" | "pending" | "claimed" | "verified" | "rejected"

  // Organization self-registration (adapted auth/onboarding task): every
  // business_profiles row was previously seed-data only -- there was no
  // user-facing path to create a genuinely NEW organization. These three
  // columns support that path without a second identity/approval system:
  // registrationNumber/contactPersonName are real fields the registration
  // form captures (matching what ckm_organisations already calls
  // "registrationNumber" for the same concept); isActive gates public
  // visibility until an admin approves via the existing adminVerifyBusiness
  // action -- defaults true so every already-seeded organization is
  // unaffected, new self-registrations insert it false.
  registrationNumber: varchar("registrationNumber", { length: 128 }),
  contactPersonName: varchar("contactPersonName", { length: 255 }),
  isActive: boolean("isActive").notNull().default(true),

  // Foundational Remediation reconciliation: the ckmOrganisationId lateral
  // bridge (migration 0018) and the jurisdictionId direct-on-domain-table
  // field (migration 0019) that previously lived here are formally
  // superseded by the canonical organizationId -> organizations.id /
  // organization_jurisdictional_presences model above. Neither 0018 nor
  // 0019's jurisdictionId addition was ever applied to the live database --
  // removing them here brings this Drizzle model back in sync with live
  // Postgres (Drizzle was ahead of the schema, generating queries that
  // referenced nonexistent columns). 0018/0019 remain on disk, unmodified,
  // formally superseded, not deleted or rewritten -- same principle as
  // every other superseded migration in this repo's history.

  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});



export const businessClaims = pgTable("business_claims", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  userId: integer("userId").notNull(),
  claimDescription: text("claimDescription"),
  evidenceUrl: varchar("evidenceUrl", { length: 512 }),
  status: text("status").notNull().default("pending"), // "pending" | "approved" | "rejected"
  reviewedBy: integer("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const businessServiceOfferings = pgTable("business_service_offerings", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  offeringType: varchar("offeringType", { length: 32 }).notNull().default("service"), // "product" | "service"
  offeringName: varchar("offeringName", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 128 }),
  priceRangeLabel: varchar("priceRangeLabel", { length: 128 }),
  // A product/service photo URL (same paste-a-URL convention as logoUrl --
  // no file-upload backend exists in this app), shown as a thumbnail on the
  // public Products & Services card.
  imageUrl: varchar("imageUrl", { length: 512 }),
  // LEGACY, read-only in practice: a flat, non-jurisdictional string[] of
  // requirement text. Section 7.2 (requirements consolidation) confirmed
  // there is no live write path to this column anywhere in the codebase
  // (no createOffering/addOffering/upsertOffering procedure exists —
  // offerings are seed/admin-DB-managed only) — it cannot grow further,
  // only be read. Superseded by the structured, jurisdiction-aware
  // business_offering_requirements table (Gate 13) for anything new.
  // Deliberately NOT migrated into that table: each string here is
  // unstructured free text ("Valid ID and KES 500 fee" mixes an identity
  // requirement and a payment requirement) with no deterministic, safe way
  // to split it into typed rows — auto-inferring that structure is a
  // product-policy decision, not an engineering one, and was explicitly
  // not made unilaterally here. Never dropped (real historic data); the
  // public profile shows it only as a fallback when no structured
  // requirements exist for an offering, never alongside/duplicating them.
  requirements: json("requirements"), // string[] — legacy/general, superseded by business_offering_requirements
  availability: varchar("availability", { length: 128 }), // "Online" | "In-Person" | "24/7" | "On-Demand"
  locationAvailability: varchar("locationAvailability", { length: 255 }),
  relatedDocuments: json("relatedDocuments"), // string[]
  relatedRegulations: json("relatedRegulations"), // string[]
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
});

// Gate 13 fix (Universal Organization Intelligence audit): the requirements
// field above is a flat, non-jurisdictional string list — it cannot express
// "this offering requires different documents in Nairobi County than in
// Mombasa County" or "this requirement only applies online, not in person",
// or represent optional/alternative/dependent requirements at all. This
// table is additive alongside it (existing readers of `requirements` are
// untouched) and implements the checklist's own formula: Offering +
// Jurisdiction + Channel + Date -> Applicable Requirements.
export const businessOfferingRequirements = pgTable("business_offering_requirements", {
  id: serial("id").primaryKey(),
  businessServiceOfferingId: integer("businessServiceOfferingId").notNull(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 20 }).notNull().default("KE"), // "KE" (nationwide) or a county/regional code — never enum-constrained to Kenya
  channel: varchar("channel", { length: 32 }).notNull().default("all"), // "online" | "in_person" | "all" | organization-defined
  requirementType: varchar("requirementType", { length: 32 }).notNull(), // "document" | "identity" | "qualification" | "age" | "location" | "membership" | "payment" | "approval" | "consent" | "certification" | "previous_action" | "other"
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  isOptional: boolean("isOptional").notNull().default(false),
  alternativeGroupId: varchar("alternativeGroupId", { length: 64 }), // requirements sharing this value are alternatives (satisfy ONE of them), not all required
  dependsOnRequirementId: integer("dependsOnRequirementId"), // self-referential — must be satisfied before this one applies
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  effectiveFrom: timestamp("effectiveFrom"),
  effectiveTo: timestamp("effectiveTo"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

// Canonical Phase 4 catalogue records. Existing business-profile JSON remains readable
// while verified organization information is progressively normalized into these tables.
export const businessLocations = pgTable("business_locations", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  locationName: varchar("locationName", { length: 255 }).notNull(),
  locationType: varchar("locationType", { length: 64 }).notNull().default("Branch"),
  address: text("address"),
  town: varchar("town", { length: 128 }),
  county: varchar("county", { length: 128 }),
  // Section 7.3: this is the location's OPERATING jurisdiction (where this
  // specific office/branch physically operates), deliberately independent
  // of the parent business_profiles row's own `country`/`jurisdictionId`
  // (its HOME/LEGAL jurisdiction). A US-incorporated company's Nairobi
  // branch has country="Kenya" here while the parent organization's own
  // jurisdiction stays "United States" -- the two are never conflated. An
  // organization's full set of operating jurisdictions is simply the
  // distinct `country` values across its business_locations rows; a
  // second/third distinct value here is what makes an organization
  // multi-jurisdiction, with no new column or table required.
  country: varchar("country", { length: 128 }).notNull().default("Kenya"),
  phone: varchar("phone", { length: 64 }),
  email: varchar("email", { length: 320 }),
  openingHours: varchar("openingHours", { length: 255 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  availableServices: json("availableServices"), // string[]
  accessibilityFeatures: json("accessibilityFeatures"), // string[]
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const businessDocuments = pgTable("business_documents", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  documentType: varchar("documentType", { length: 64 }).notNull().default("document"),
  summary: text("summary"),
  documentUrl: varchar("documentUrl", { length: 512 }),
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  versionLabel: varchar("versionLabel", { length: 64 }),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  isPublished: boolean("isPublished").notNull().default(false),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const businessMedia = pgTable("business_media", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  mediaType: varchar("mediaType", { length: 32 }).notNull(), // "video" | "image" | "audio"
  title: varchar("title", { length: 255 }).notNull(),
  caption: text("caption"),
  mediaUrl: varchar("mediaUrl", { length: 512 }).notNull(),
  thumbnailUrl: varchar("thumbnailUrl", { length: 512 }),
  actionUrl: varchar("actionUrl", { length: 512 }),
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  isFeatured: boolean("isFeatured").notNull().default(false),
  isPublished: boolean("isPublished").notNull().default(false),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const businessContentProvenance = pgTable("business_content_provenance", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  contentType: varchar("contentType", { length: 64 }).notNull(),
  contentId: integer("contentId"),
  sourceName: varchar("sourceName", { length: 255 }).notNull(),
  sourceUrl: varchar("sourceUrl", { length: 512 }).notNull(),
  sourcePublishedAt: timestamp("sourcePublishedAt"),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull().default("unverified"),
  verifiedAt: timestamp("verifiedAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const businessFeedback = pgTable("business_feedback", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  submittedByUserId: integer("submittedByUserId"),
  authorName: varchar("authorName", { length: 255 }),
  rating: integer("rating").default(5),
  experienceType: text("experienceType").notNull().default("positive"), // "positive" | "neutral" | "negative" | "question"
  feedbackText: text("feedbackText").notNull(),
  isPrivateToBusinessOnly: boolean("isPrivateToBusinessOnly").notNull().default(false),
  isAnonymous: boolean("isAnonymous").notNull().default(false),
  moderationStatus: text("moderationStatus").notNull().default("approved"), // "pending" | "approved" | "rejected"
  submittedAt: timestamp("submittedAt").defaultNow(),
});
export type BusinessFeedbackRow = typeof businessFeedback.$inferSelect;

// Organization-submitted real events (summits, exhibitions, trade fairs) for
// the Opportunities section. Modeled on civicHearings' date/venue/
// registration shape, stripped of hearing-only fields (oral-submission
// slots, minutes/transcript machinery) that don't apply to a business
// event. Unlike businessAnnouncements (auto-published) or businessFeedback
// (approved-by-default), this uses real pre-publish moderation --
// moderationStatus defaults to "pending" since an event is a structured
// public listing, not a low-risk text blurb -- so a submitted event is
// invisible to the public until an admin approves it.
export const businessEvents = pgTable("business_events", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  submittedByUserId: integer("submittedByUserId").notNull(),
  title: varchar("title", { length: 512 }).notNull(),
  description: text("description"),
  eventType: varchar("eventType", { length: 32 }).notNull().default("summit"), // summit | exhibition | conference | trade_fair | workshop | other
  scheduledStart: timestamp("scheduledStart").notNull(),
  scheduledEnd: timestamp("scheduledEnd"),
  venueName: varchar("venueName", { length: 255 }),
  venueAddress: text("venueAddress"),
  county: varchar("county", { length: 128 }),
  isVirtual: boolean("isVirtual").notNull().default(false),
  virtualLink: varchar("virtualLink", { length: 512 }),
  registrationUrl: varchar("registrationUrl", { length: 512 }),
  registrationOpensAt: timestamp("registrationOpensAt"),
  registrationClosesAt: timestamp("registrationClosesAt"),
  contactEmail: varchar("contactEmail", { length: 255 }),
  contactPhone: varchar("contactPhone", { length: 64 }),
  // upcoming -> ongoing -> completed | cancelled
  status: varchar("status", { length: 32 }).notNull().default("upcoming"),
  // "pending" | "approved" | "rejected" -- separate from `status` above:
  // this is the review workflow, `status` is the event's own real-world
  // lifecycle.
  moderationStatus: text("moderationStatus").notNull().default("pending"),
  moderatedByUserId: integer("moderatedByUserId"),
  moderationNotes: text("moderationNotes"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type BusinessEvent = typeof businessEvents.$inferSelect;
export type InsertBusinessEvent = typeof businessEvents.$inferInsert;

export const businessInquiries = pgTable("business_inquiries", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  senderName: varchar("senderName", { length: 255 }).notNull(),
  senderEmail: varchar("senderEmail", { length: 320 }).notNull(),
  senderPhone: varchar("senderPhone", { length: 64 }),
  subject: varchar("subject", { length: 255 }),
  message: text("message").notNull(),
  status: text("status").notNull().default("unread"), // "unread" | "read" | "responded"
  createdAt: timestamp("createdAt").defaultNow(),
  // Single-reply enquiry response (HAKI commercial packages Phase 2,
  // 2026-10-02) -- not a full thread, matching the document's own
  // "organization responds" step without over-building a messaging system.
  response: text("response"),
  respondedAt: timestamp("respondedAt"),
  respondedByUserId: integer("respondedByUserId").references(() => users.id, { onDelete: "set null" }),
});

export const businessResponses = pgTable("business_responses", {
  id: serial("id").primaryKey(),
  feedbackId: integer("feedbackId").notNull(),
  respondedByUserId: integer("respondedByUserId").notNull(),
  responseText: text("responseText").notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const businessModerationEvents = pgTable("business_moderation_events", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId"),
  feedbackId: integer("feedbackId"),
  moderatorId: integer("moderatorId").notNull(),
  action: text("action").notNull(), // "approved" | "rejected" | "flagged" | "removed"
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type BusinessClaim = typeof businessClaims.$inferSelect;
export type BusinessServiceOffering = typeof businessServiceOfferings.$inferSelect;
export type BusinessLocation = typeof businessLocations.$inferSelect;
export type BusinessDocument = typeof businessDocuments.$inferSelect;
export type BusinessMedia = typeof businessMedia.$inferSelect;
export type BusinessContentProvenance = typeof businessContentProvenance.$inferSelect;
export type BusinessFeedback = typeof businessFeedback.$inferSelect;
export type BusinessInquiry = typeof businessInquiries.$inferSelect;

// ─── Accessibility & Inclusion ───────────────────────────────────────────────
export const accessibilityReports = pgTable("accessibility_reports", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  targetType: text("targetType").notNull(), // "physical_location" | "digital_service" | "journey_step" | "other"
  // Nullable (MASTER/10 Track 5.4): no lookup UI exists to resolve a real
  // record ID from the free-text targetReference below; this was previously
  // NOT NULL and always received a fake placeholder 0. targetReference is
  // the real, honest signal for manual report review.
  targetId: integer("targetId"),
  targetReference: text("targetReference"),
  accessibilityType: text("accessibilityType").notNull(), // "mobility" | "visual" | "hearing" | "cognitive" | "other"
  issueDescription: text("issueDescription").notNull(),
  suggestedImprovement: text("suggestedImprovement"),
  status: text("status").notNull().default("reported"), // "reported" | "under_review" | "action_taken" | "dismissed"
  createdAt: timestamp("createdAt").defaultNow(),
});

export const inclusionProfiles = pgTable("inclusion_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().unique(),
  preferredLanguage: varchar("preferredLanguage", { length: 10 }).default("sw"),
  readingLevel: text("readingLevel").default("intermediate"), // "basic" | "intermediate" | "advanced"
  assistiveTechUsed: text("assistiveTechUsed"),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const inclusiveContentVariants = pgTable("inclusive_content_variants", {
  id: serial("id").primaryKey(),
  originalContentType: varchar("originalContentType", { length: 64 }).notNull(),
  originalContentId: integer("originalContentId").notNull(),
  variantType: text("variantType").notNull(), // "simplified_text" | "audio_transcript" | "braille_ready" | "sign_language_video"
  variantContent: text("variantContent").notNull(),
  language: varchar("language", { length: 10 }).default("sw"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type AccessibilityReport = typeof accessibilityReports.$inferSelect;
export type InclusionProfile = typeof inclusionProfiles.$inferSelect;
export type InclusiveContentVariant = typeof inclusiveContentVariants.$inferSelect;

// ─── Sprint 5: Official Documents Registry ────────────────────────────────────
export const officialDocuments = pgTable("official_documents", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  uuid: varchar("uuid", { length: 64 }).notNull(),
  title: text("title").notNull(),
  category: varchar("category", { length: 64 }).notNull(), // identity, civil, tax, transport, land, business, legal, education
  issuingAuthority: text("issuingAuthority").notNull(),
  validityPeriod: text("validityPeriod"),
  renewalRules: text("renewalRules"),
  replacementRules: text("replacementRules"),
  legalAuthority: text("legalAuthority"),
  dependencies: json("dependencies").$type<string[]>(),
  lifecycle: text("lifecycle").default("active").notNull(), // active, legacy, superseded
  fees: json("fees").$type<{ label: string; amount: string; currency: string }[]>(),
  processingTime: text("processingTime"),
  version: varchar("version", { length: 32 }).default("1.0.0").notNull(),
  provenance: text("provenance"),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type OfficialDocument = typeof officialDocuments.$inferSelect;

// ─── Sprint 5: Service & Entity Quality Scores ────────────────────────────────
export const serviceQualityScores = pgTable("service_quality_scores", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(), // service, institution, journey, document, knowledge
  entitySlug: varchar("entitySlug", { length: 128 }).notNull(),
  completenessScore: real("completenessScore").default(1.0).notNull(),
  provenanceScore: real("provenanceScore").default(1.0).notNull(),
  verificationScore: real("verificationScore").default(1.0).notNull(),
  reviewCurrencyScore: real("reviewCurrencyScore").default(1.0).notNull(),
  relationshipIntegrityScore: real("relationshipIntegrityScore").default(1.0).notNull(),
  searchabilityScore: real("searchabilityScore").default(1.0).notNull(),
  offlineReadinessScore: real("offlineReadinessScore").default(1.0).notNull(),
  overallQualityScore: real("overallQualityScore").default(1.0).notNull(),
  assessmentDetails: json("assessmentDetails"),
  assessedAt: timestamp("assessedAt").defaultNow().notNull(),
});

export type ServiceQualityScore = typeof serviceQualityScores.$inferSelect;

// ─── Sprint 5: National Relationship Graph ───────────────────────────────────
export const nationalRelationshipGraph = pgTable("national_relationship_graph", {
  id: serial("id").primaryKey(),
  citizenId: varchar("citizenId", { length: 64 }),
  intentSlug: varchar("intentSlug", { length: 128 }).notNull(),
  lifeEventSlug: varchar("lifeEventSlug", { length: 128 }),
  serviceSlug: varchar("serviceSlug", { length: 128 }).notNull(),
  journeySlug: varchar("journeySlug", { length: 128 }).notNull(),
  institutionKey: varchar("institutionKey", { length: 128 }).notNull(),
  officeKey: varchar("officeKey", { length: 128 }),
  documentSlug: varchar("documentSlug", { length: 128 }),
  lawSlug: varchar("lawSlug", { length: 128 }),
  notificationTemplate: text("notificationTemplate"),
  analyticsEvent: varchar("analyticsEvent", { length: 128 }),
  offlineBundleKey: varchar("offlineBundleKey", { length: 128 }),
  aiGuidancePrompt: text("aiGuidancePrompt"),
  graphVersion: varchar("graphVersion", { length: 32 }).default("1.0.0").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NationalRelationshipGraphNode = typeof nationalRelationshipGraph.$inferSelect;

// ─── Sprint 5: Knowledge Governance Audit Logs ──────────────────────────────
export const knowledgeGovernanceLogs = pgTable("knowledge_governance_logs", {
  id: serial("id").primaryKey(),
  articleSlug: varchar("articleSlug", { length: 128 }).notNull(),
  sourceAuthority: text("sourceAuthority").notNull(),
  effectiveDate: varchar("effectiveDate", { length: 64 }).notNull(),
  supersededVersion: varchar("supersededVersion", { length: 64 }),
  reviewSchedule: text("reviewSchedule"),
  applicableCounties: json("applicableCounties").$type<string[]>(),
  relatedLaws: json("relatedLaws").$type<string[]>(),
  relatedServices: json("relatedServices").$type<string[]>(),
  relatedJourneys: json("relatedJourneys").$type<string[]>(),
  reviewStatus: varchar("reviewStatus", { length: 64 }).default("APPROVED").notNull(),
  loggedAt: timestamp("loggedAt").defaultNow().notNull(),
});

export type KnowledgeGovernanceLog = typeof knowledgeGovernanceLogs.$inferSelect;

// ─── Phase 13: Analytics & Reporting ──────────────────────────────────────────
export const analyticsEvents = pgTable("analytics_events", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  sessionId: varchar("sessionId", { length: 128 }),
  eventType: varchar("eventType", { length: 64 }).notNull(),
  entityType: varchar("entityType", { length: 64 }),
  entityId: integer("entityId"),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;

export const reportSnapshots = pgTable("report_snapshots", {
  id: serial("id").primaryKey(),
  reportType: varchar("reportType", { length: 64 }).notNull(),
  periodStart: date("periodStart").notNull(),
  periodEnd: date("periodEnd").notNull(),
  data: json("data").notNull(),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
});

export type ReportSnapshot = typeof reportSnapshots.$inferSelect;


// ─── Volume II Phase 5 — Notice Subscriptions ────────────────────────────────
export const noticeSubscriptions = pgTable("notice_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  sourceId: integer("sourceId"), // NULL = all sources
  category: varchar("category", { length: 64 }), // NULL = all categories
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NoticeSubscription = typeof noticeSubscriptions.$inferSelect;
export type InsertNoticeSubscription = typeof noticeSubscriptions.$inferInsert;

// ─── Volume I Chapter 4 — User Archetype Register ────────────────────────────
export const userArchetypes = pgTable("user_archetypes", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  label: text("label").notNull(),
  group: varchar("group", { length: 64 }).notNull(),
  description: text("description").notNull(),
  primaryNeeds: json("primaryNeeds").notNull().$type<string[]>(),
  primaryCapabilities: json("primaryCapabilities").notNull().$type<string[]>(),
  constraints: json("constraints").notNull().$type<string[]>(),
  preferredInteractions: json("preferredInteractions").notNull().$type<string[]>(),
  trustConsiderations: text("trustConsiderations"),
  accessibilityFlags: json("accessibilityFlags").notNull().$type<string[]>(),
  supportedIntentSlugs: json("supportedIntentSlugs").notNull().$type<string[]>(),
  lifecycleStatus: varchar("lifecycleStatus", { length: 32 }).notNull().default("active"),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type UserArchetypeRow = typeof userArchetypes.$inferSelect;

export const userArchetypeJourneyMappings = pgTable("user_archetype_journey_mappings", {
  id: serial("id").primaryKey(),
  archetypeId: integer("archetypeId").notNull(),
  journeyTemplateId: integer("journeyTemplateId").notNull(),
  relevanceScore: integer("relevanceScore").notNull().default(0),
  coverageStatus: varchar("coverageStatus", { length: 32 }).notNull().default("configured"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type UserArchetypeJourneyMappingRow = typeof userArchetypeJourneyMappings.$inferSelect;

// ─── Civic Polls & Surveys — retained contract from 0023_civic_polls_and_surveys.sql ───
// These definitions restore the application type contract only. The authoritative

// ─── Phase 13: Analytics & Reporting ──────────────────────────────────────────
export type ReportSnapshotRow = typeof reportSnapshots.$inferSelect;

// ─── Volume II Phase 5 — Organization & Economic Intelligence Foundation ───────
export const phase5AnalyticsEvents = pgTable("phase5_analytics_events", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenantId", { length: 64 }).notNull().default("default"),
  organizationId: integer("organizationId"),
  userId: integer("userId"),
  sessionId: varchar("sessionId", { length: 128 }),
  eventType: varchar("eventType", { length: 64 }).notNull(), // "discover" | "verify" | "navigate" | "observe" | "connect" | "interpret"
  entityType: varchar("entityType", { length: 64 }), // "organization" | "service" | "product" | "journey" | "branch" | "notice" | "regulation"
  entityId: integer("entityId"),
  channel: varchar("channel", { length: 64 }).notNull().default("web"), // "web" | "mobile" | "ussd" | "whatsapp" | "api"
  metadata: json("metadata"),
  provenance: varchar("provenance", { length: 128 }).notNull().default("official_organization_information"),
  confidenceScore: integer("confidenceScore").notNull().default(100),
  consentGiven: boolean("consentGiven").notNull().default(true),
  idempotencyKey: varchar("idempotencyKey", { length: 128 }).unique(),
  occurredAt: timestamp("occurredAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Phase5AnalyticsEvent = typeof phase5AnalyticsEvents.$inferSelect;
export type InsertPhase5AnalyticsEvent = typeof phase5AnalyticsEvents.$inferInsert;

export const phase5SemanticMetrics = pgTable("phase5_semantic_metrics", {
  id: serial("id").primaryKey(),
  metricId: varchar("metricId", { length: 128 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  businessQuestion: text("businessQuestion").notNull(),
  definition: text("definition").notNull(),
  formula: text("formula").notNull(),
  entityGrain: varchar("entityGrain", { length: 64 }).notNull(), // "organization" | "industry" | "county" | "global"
  dimensions: json("dimensions").notNull().$type<string[]>(),
  timeWindow: varchar("timeWindow", { length: 32 }).notNull().default("30d"),
  currentValue: text("currentValue").notNull(),
  trendPercentage: varchar("trendPercentage", { length: 32 }),
  provenance: varchar("provenance", { length: 128 }).notNull().default("haki_generated_aggregated_intelligence"),
  confidenceScore: integer("confidenceScore").notNull().default(95),
  sampleSize: integer("sampleSize").notNull().default(0),
  minimumAggregationThreshold: integer("minimumAggregationThreshold").notNull().default(10),
  dataStatus: varchar("dataStatus", { length: 32 }).notNull().default("measured"), // "measured" | "insufficient_sample" | "fallback"
  caveats: text("caveats"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Phase5SemanticMetric = typeof phase5SemanticMetrics.$inferSelect;
export type InsertPhase5SemanticMetric = typeof phase5SemanticMetrics.$inferInsert;

export const phase5ProvenanceRecords = pgTable("phase5_provenance_records", {
  id: serial("id").primaryKey(),
  targetEntity: varchar("targetEntity", { length: 64 }).notNull(),
  targetEntityId: integer("targetEntityId").notNull(),
  evidenceClass: varchar("evidenceClass", { length: 128 }).notNull(), // "official_government_information" | "verified_organization_submission" | "haki_generated_aggregated_intelligence"
  sourceUrl: varchar("sourceUrl", { length: 512 }),
  verifiedBy: varchar("verifiedBy", { length: 255 }),
  verificationMethod: varchar("verificationMethod", { length: 128 }).notNull().default("direct_registry_sync"),
  confidenceScore: integer("confidenceScore").notNull().default(100),
  isFresh: boolean("isFresh").notNull().default(true),
  verifiedAt: timestamp("verifiedAt").defaultNow().notNull(),
});

export type Phase5ProvenanceRecord = typeof phase5ProvenanceRecords.$inferSelect;
export type InsertPhase5ProvenanceRecord = typeof phase5ProvenanceRecords.$inferInsert;

// ─── Operational Intelligence (OPS) & Platform Control Plane (PCP) ─────────────
// These 20 tables were, until this migration, created only as a side effect of
// application traffic via raw, unguarded `CREATE TABLE IF NOT EXISTS` calls in
// server/routers/ops.ts (`ensureOpsTables`) and server/routers/pcp.ts
// (`ensurePcpTables`) — never represented in Drizzle's type system. Column
// shapes below are transcribed directly from a live production schema snapshot
// (haki-transfer-package/ARCHIVE/CANONICAL-TABLE-MATRIX.md, collected
// 2026-08-17), not from either of the two prior, mutually-inconsistent raw-SQL
// definitions (the pre-conversion MySQL migration files `drizzle/0008_operational_intelligence.sql`/
// `drizzle/0010_platform_control_plane.sql`, and `ensureOpsTables`/`ensurePcpTables`
// themselves) — both of which disagree with production and with each other.
// See MASTER/03 §2.1.1 and MASTER/10 Track 2 for the full investigation.

export const opsEntityStatus = pgTable("ops_entity_status", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  entityType: varchar("entityType", { length: 80 }),
  entityId: integer("entityId"),
  entitySlug: varchar("entitySlug", { length: 200 }),
  operationalStatus: varchar("operationalStatus", { length: 64 }).default("operational"),
  availabilityPct: real("availabilityPct").default(100),
  avgResponseHours: real("avgResponseHours").default(24),
  backlogCount: integer("backlogCount").default(0),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
  // Class-B expansion (MASTER/10 ops/pcp reconciliation, approved 2026-08-17):
  // confirmed live consumers in OrganisationTrustProfile.tsx / TrustIntelligenceDashboard.tsx.
  statusMessage: text("statusMessage"),
  alternativeLocations: text("alternativeLocations"),
  recommendedActions: text("recommendedActions"),
  citizenSatisfaction: real("citizenSatisfaction"),
  operationalConfidence: integer("operationalConfidence").default(50),
});

export const opsStatusHistory = pgTable("ops_status_history", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  entityType: varchar("entityType", { length: 80 }),
  entityId: integer("entityId"),
  entitySlug: varchar("entitySlug", { length: 200 }),
  previousStatus: varchar("previousStatus", { length: 64 }),
  newStatus: varchar("newStatus", { length: 64 }),
  reason: text("reason"),
  changedBy: varchar("changedBy", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const opsSignals = pgTable("ops_signals", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  signalType: varchar("signalType", { length: 80 }),
  entityType: varchar("entityType", { length: 80 }),
  entityId: integer("entityId"),
  severity: varchar("severity", { length: 32 }).default("info"),
  title: text("title"),
  description: text("description"),
  source: varchar("source", { length: 255 }),
  status: varchar("status", { length: 32 }).default("active"),
  createdAt: timestamp("createdAt").defaultNow(),
  // Class-B expansion (approved 2026-08-17): AdminOps.tsx's signal intake/review
  // console is live but was writing to columns that never existed in production.
  originatorType: varchar("originatorType", { length: 32 }).default("citizen"),
  confidenceScore: integer("confidenceScore").default(50),
  locationJson: text("locationJson"),
  affectedEntities: text("affectedEntities"),
  estimatedDuration: integer("estimatedDuration"),
  expiresAt: timestamp("expiresAt"),
  evidenceJson: text("evidenceJson"),
  reviewStatus: varchar("reviewStatus", { length: 32 }).default("pending"),
  reviewedById: integer("reviewedById"),
  reviewedAt: timestamp("reviewedAt"),
  reviewNotes: text("reviewNotes"),
  resolutionStatus: varchar("resolutionStatus", { length: 32 }),
});

export const opsServicePerformance = pgTable("ops_service_performance", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  serviceSlug: varchar("serviceSlug", { length: 200 }),
  successRatePct: real("successRatePct").default(95.0),
  avgProcessingDays: real("avgProcessingDays").default(3.0),
  userRating: real("userRating").default(4.2),
  updatedAt: timestamp("updatedAt").defaultNow(),
  // Class-B expansion (approved 2026-08-17): the period-based SLA model backing
  // OrganisationTrustProfile.tsx and TrustIntelligenceDashboard.tsx's trend/momentum
  // sections, which the original flat columns above cannot represent.
  entityType: varchar("entityType", { length: 80 }),
  entityId: integer("entityId"),
  entitySlug: varchar("entitySlug", { length: 200 }),
  periodType: varchar("periodType", { length: 32 }).default("monthly"),
  periodStart: timestamp("periodStart"),
  periodEnd: timestamp("periodEnd"),
  officialTimelineDays: integer("officialTimelineDays"),
  actualMedianDays: real("actualMedianDays"),
  actualP90Days: real("actualP90Days"),
  totalRequests: integer("totalRequests").default(0),
  completedRequests: integer("completedRequests").default(0),
  failedRequests: integer("failedRequests").default(0),
  abandonedRequests: integer("abandonedRequests").default(0),
  totalDelayed: integer("totalDelayed").default(0),
  repeatVisits: integer("repeatVisits").default(0),
  completionRatePct: real("completionRatePct"),
  failureRatePct: real("failureRatePct"),
  abandonmentRatePct: real("abandonmentRatePct"),
  slaCompliancePct: real("slaCompliancePct"),
  avgOfficeVisits: real("avgOfficeVisits"),
  avgWaitTimeMinutes: real("avgWaitTimeMinutes"),
  citizenEffortScore: real("citizenEffortScore"),
  resolutionQualityScore: real("resolutionQualityScore"),
  operationalStabilityPct: real("operationalStabilityPct"),
  uptimePct: real("uptimePct"),
  sampleSize: integer("sampleSize").default(0),
  confidenceScore: integer("confidenceScore").default(50),
}, (table) => ({
  // Declared here for Drizzle's onConflictDoUpdate() target matching; the
  // actual migration (0005) creates this as a UNIQUE INDEX of the same name,
  // not a table constraint — see that file's header comment for why.
  periodUnique: unique("ops_service_performance_period_unique").on(
    table.entityType, table.entityId, table.periodType, table.periodStart
  ),
}));

export const opsQualityScores = pgTable("ops_quality_scores", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  entityType: varchar("entityType", { length: 80 }),
  entityId: integer("entityId"),
  score: real("score").default(85.0),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const opsCitizenExperiences = pgTable("ops_citizen_experiences", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE").notNull(),
  entityType: varchar("entityType", { length: 80 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 200 }),
  workflowSlug: varchar("workflowSlug", { length: 200 }),
  outcomeType: varchar("outcomeType", { length: 64 }).notNull(),
  sessionHash: varchar("sessionHash", { length: 255 }),
  countyCode: varchar("countyCode", { length: 50 }),
  deviceType: varchar("deviceType", { length: 50 }).default("mobile"),
  networkType: varchar("networkType", { length: 50 }).default("online"),
  satisfactionScore: integer("satisfactionScore"),
  effortScore: integer("effortScore"),
  completionTimeMinutes: integer("completionTimeMinutes"),
  stepsCompleted: integer("stepsCompleted"),
  totalSteps: integer("totalSteps"),
  feedbackText: text("feedbackText"),
  feedbackLanguage: varchar("feedbackLanguage", { length: 10 }).default("en"),
  isAnonymised: boolean("isAnonymised").default(true),
  consentGiven: boolean("consentGiven").default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const opsChangeIntelligence = pgTable("ops_change_intelligence", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  changeType: varchar("changeType", { length: 80 }),
  title: text("title"),
  description: text("description"),
  impact: varchar("impact", { length: 32 }).default("medium"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const opsRecommendations = pgTable("ops_recommendations", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  category: varchar("category", { length: 128 }),
  title: text("title"),
  description: text("description"),
  priority: varchar("priority", { length: 32 }).default("medium"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const opsAnalyticsSnapshots = pgTable("ops_analytics_snapshots", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  metric: varchar("metric", { length: 128 }),
  value: real("value"),
  snapshotDate: timestamp("snapshotDate").defaultNow(),
});

export const opsAiLearningEvents = pgTable("ops_ai_learning_events", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  eventType: varchar("eventType", { length: 80 }),
  details: text("details"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const opsAiModelPerformance = pgTable("ops_ai_model_performance", {
  id: serial("id").primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }).default("KE"),
  model: varchar("model", { length: 128 }),
  accuracy: real("accuracy"),
  latencyms: real("latencyms"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const pcpConfig = pgTable("pcp_config", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 255 }).notNull(),
  scope: varchar("scope", { length: 64 }).notNull().default("global"),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }),
  county: varchar("county", { length: 128 }),
  valueType: varchar("valueType", { length: 32 }).notNull().default("string"),
  value: text("value"),
  description: text("description"),
  isSecret: boolean("isSecret").default(false),
  version: integer("version").default(1),
  updatedBy: varchar("updatedBy", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

// NOTE: this table's live columns are genuinely lowercase (not camelCase) —
// confirmed via CANONICAL-TABLE-MATRIX.md, unlike every other table in this
// section. This reflects a real, historical raw-SQL creation defect (unquoted
// identifiers folded by Postgres), preserved here to match ground truth rather
// than "corrected" to what it should have been. `createdat` is also `text`,
// not `timestamp`, in production — see MASTER/10 for the follow-up task to
// investigate and, if warranted, migrate this table onto the standard shape.
export const pcpConfigHistory = pgTable("pcp_config_history", {
  id: serial("id").primaryKey(),
  configKey: varchar("configkey", { length: 255 }).notNull(),
  scope: varchar("scope", { length: 64 }).notNull(),
  previousVal: text("previousval"),
  newVal: text("newval"),
  changedBy: text("changedby"),
  reason: text("reason"),
  createdAt: text("createdat"),
});

export const pcpFeatureFlags = pgTable("pcp_feature_flags", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 255 }).notNull(),
  displayName: text("displayName").notNull(),
  description: text("description"),
  enabled: boolean("enabled").notNull().default(false),
  rolloutMode: varchar("rolloutMode", { length: 32 }).notNull().default("global"),
  rolloutPct: integer("rolloutPct").notNull().default(100),
  targetAudience: text("targetAudience"),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }),
  county: varchar("county", { length: 128 }),
  platform: varchar("platform", { length: 32 }),
  minAppVersion: varchar("minAppVersion", { length: 32 }),
  maxAppVersion: varchar("maxAppVersion", { length: 32 }),
  environment: varchar("environment", { length: 32 }).notNull().default("production"),
  effectiveDate: text("effectiveDate"),
  expiryDate: text("expiryDate"),
  dependencies: text("dependencies"),
  owner: varchar("owner", { length: 255 }),
  tags: text("tags"),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const pcpFlagHistory = pgTable("pcp_flag_history", {
  id: serial("id").primaryKey(),
  flagKey: varchar("flagKey", { length: 255 }).notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  previousVal: text("previousVal"),
  newVal: text("newVal"),
  changedBy: varchar("changedBy", { length: 255 }),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const pcpKillSwitches = pgTable("pcp_kill_switches", {
  id: serial("id").primaryKey(),
  capability: varchar("capability", { length: 128 }).notNull().unique(),
  isKilled: boolean("isKilled").notNull().default(false),
  killedBy: varchar("killedBy", { length: 255 }),
  reason: text("reason"),
  killedAt: timestamp("killedAt").defaultNow(),
});

export const pcpAnnouncements = pgTable("pcp_announcements", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  announcementType: varchar("announcementType", { length: 32 }).default("info"),
  severity: varchar("severity", { length: 32 }).default("info"),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }),
  county: varchar("county", { length: 128 }),
  targetAudience: varchar("targetAudience", { length: 32 }).default("all"),
  isActive: boolean("isActive").default(true),
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
  // Class-B expansion (approved 2026-08-17): AdminControlPlane.tsx's announcement
  // editor is a live bilingual (en/sw) CTA-capable console; production only ever
  // had the generic title/message pair above.
  titleEn: text("titleEn"),
  titleSw: text("titleSw"),
  bodyEn: text("bodyEn"),
  bodySw: text("bodySw"),
  ctaLabel: text("ctaLabel"),
  ctaUrl: text("ctaUrl"),
});

export const pcpExperiments = pgTable("pcp_experiments", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  status: varchar("status", { length: 32 }).default("draft"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
  // Class-B expansion (approved 2026-08-17): AdminControlPlane.tsx's experiment
  // editor is a live A/B-testing console that was writing to columns production
  // never had.
  hypothesis: text("hypothesis"),
  type: varchar("type", { length: 32 }).default("ab"),
  rolloutPct: integer("rolloutPct").default(100),
  jurisdictionCode: varchar("jurisdictionCode", { length: 10 }),
  startsAt: timestamp("startsAt"),
  endsAt: timestamp("endsAt"),
});

export const pcpExperimentVariants = pgTable("pcp_experiment_variants", {
  id: serial("id").primaryKey(),
  experimentKey: varchar("experimentKey", { length: 255 }).notNull(),
  variantKey: varchar("variantKey", { length: 255 }).notNull(),
  weight: integer("weight").default(50),
  config: text("config"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const pcpExperimentEvents = pgTable("pcp_experiment_events", {
  id: serial("id").primaryKey(),
  experimentKey: varchar("experimentKey", { length: 255 }).notNull(),
  variantKey: varchar("variantKey", { length: 255 }).notNull(),
  eventType: varchar("eventType", { length: 80 }).notNull(),
  sessionHash: varchar("sessionHash", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow(),
});

// ─── Knowledge Governance (Deferred Work Audit remediation, Phase 1) ────────
// server/routers/governance.ts targeted these 11 tables since Phase 22, via
// raw, unparameterized SQL, but none of them were ever created -- every
// procedure threw at runtime and the live /admin/governance dashboard has
// been non-functional this whole time. Provisioned here for the first time,
// matching exactly the columns governance.ts's Zod inputs already assume.
export const govSources = pgTable("gov_sources", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  title: varchar("title", { length: 500 }).notNull(),
  sourceType: varchar("sourceType", { length: 64 }).notNull(),
  issuingAuthority: varchar("issuingAuthority", { length: 255 }),
  publisher: varchar("publisher", { length: 255 }),
  publicationDate: varchar("publicationDate", { length: 32 }),
  effectiveDate: varchar("effectiveDate", { length: 32 }),
  reviewDate: varchar("reviewDate", { length: 32 }),
  url: varchar("url", { length: 1024 }),
  documentIdentifier: varchar("documentIdentifier", { length: 255 }),
  reliability: varchar("reliability", { length: 32 }).notNull().default("unverified"),
  status: varchar("status", { length: 32 }).notNull().default("active"),
  language: varchar("language", { length: 16 }).notNull().default("en"),
  version: varchar("version", { length: 32 }),
  notes: text("notes"),
  createdBy: integer("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govEvidence = pgTable("gov_evidence", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 255 }),
  factField: varchar("factField", { length: 128 }).notNull(),
  factValue: text("factValue").notNull(),
  sourceId: integer("sourceId").notNull().references(() => govSources.id, { onDelete: "cascade" }),
  evidenceType: varchar("evidenceType", { length: 32 }).notNull().default("primary"),
  confidenceScore: integer("confidenceScore").notNull().default(80),
  notes: text("notes"),
  expiresAt: timestamp("expiresAt"),
  isActive: boolean("isActive").notNull().default(true),
  createdBy: integer("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govVersions = pgTable("gov_versions", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 255 }),
  versionNumber: integer("versionNumber").notNull(),
  status: varchar("status", { length: 32 }).notNull().default("draft"),
  snapshotJson: text("snapshotJson").notNull(),
  changeSummary: text("changeSummary"),
  changeReason: text("changeReason"),
  authorId: integer("authorId"),
  approverId: integer("approverId"),
  publishedAt: timestamp("publishedAt"),
  supersededAt: timestamp("supersededAt"),
  effectiveAt: timestamp("effectiveAt"),
  scheduledFor: timestamp("scheduledFor"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govVerificationMetadata = pgTable("gov_verification_metadata", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 255 }),
  verificationStatus: varchar("verificationStatus", { length: 32 }).notNull(),
  verificationMethod: varchar("verificationMethod", { length: 64 }).notNull().default("manual_review"),
  reviewFrequency: varchar("reviewFrequency", { length: 32 }).notNull().default("quarterly"),
  nextReviewDate: timestamp("nextReviewDate"),
  confidenceLevel: varchar("confidenceLevel", { length: 32 }).notNull().default("unknown"),
  verificationNotes: text("verificationNotes"),
  verifiedById: integer("verifiedById"),
  verifiedByName: varchar("verifiedByName", { length: 255 }),
  verificationDate: timestamp("verificationDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govVerificationHistory = pgTable("gov_verification_history", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  previousStatus: varchar("previousStatus", { length: 32 }),
  newStatus: varchar("newStatus", { length: 32 }).notNull(),
  changedById: integer("changedById"),
  changedByName: varchar("changedByName", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govEditorialTasks = pgTable("gov_editorial_tasks", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 255 }),
  taskType: varchar("taskType", { length: 64 }).notNull(),
  assignedToId: integer("assignedToId"),
  assignedToName: varchar("assignedToName", { length: 255 }),
  assignedById: integer("assignedById"),
  dueDate: timestamp("dueDate"),
  notes: text("notes"),
  priority: varchar("priority", { length: 16 }).notNull().default("medium"),
  status: varchar("status", { length: 32 }).notNull().default("open"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govAuditTrail = pgTable("gov_audit_trail", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  actorId: integer("actorId"),
  actorName: varchar("actorName", { length: 255 }),
  actorRole: varchar("actorRole", { length: 64 }),
  changeJson: json("changeJson"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govQualityScores = pgTable("gov_quality_scores", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 255 }),
  completenessScore: integer("completenessScore").notNull(),
  accuracyScore: integer("accuracyScore").notNull(),
  consistencyScore: integer("consistencyScore").notNull(),
  freshnessScore: integer("freshnessScore").notNull(),
  evidenceCoverageScore: integer("evidenceCoverageScore").notNull(),
  verificationScore: integer("verificationScore").notNull(),
  relationshipScore: integer("relationshipScore").notNull(),
  languageQualityScore: integer("languageQualityScore").notNull(),
  accessibilityScore: integer("accessibilityScore").notNull(),
  aiReadinessScore: integer("aiReadinessScore").notNull(),
  offlineReadinessScore: integer("offlineReadinessScore").notNull(),
  overallScore: integer("overallScore").notNull(),
  minimumThreshold: integer("minimumThreshold").notNull().default(60),
  meetsThreshold: boolean("meetsThreshold").notNull(),
  scoringNotes: text("scoringNotes"),
  lastScoredAt: timestamp("lastScoredAt"),
  scoredById: integer("scoredById"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govChangeFlags = pgTable("gov_change_flags", {
  id: serial("id").primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: integer("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 255 }),
  flagType: varchar("flagType", { length: 64 }).notNull(),
  severity: varchar("severity", { length: 16 }).notNull().default("warning"),
  description: text("description").notNull(),
  sourceUrl: varchar("sourceUrl", { length: 1024 }),
  status: varchar("status", { length: 32 }).notNull().default("open"),
  resolvedById: integer("resolvedById"),
  resolvedAt: timestamp("resolvedAt"),
  resolutionNotes: text("resolutionNotes"),
  detectedAt: timestamp("detectedAt").defaultNow().notNull(),
});

export const govImportJobs = pgTable("gov_import_jobs", {
  id: serial("id").primaryKey(),
  jobName: varchar("jobName", { length: 255 }).notNull(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  importFormat: varchar("importFormat", { length: 32 }).notNull(),
  sourceFileUrl: varchar("sourceFileUrl", { length: 1024 }),
  mappingJson: json("mappingJson"),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  totalRecords: integer("totalRecords"),
  validRecords: integer("validRecords"),
  invalidRecords: integer("invalidRecords"),
  importedRecords: integer("importedRecords"),
  errorLog: json("errorLog"),
  createdById: integer("createdById"),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const govKnowledgeEdges = pgTable("gov_knowledge_edges", {
  id: serial("id").primaryKey(),
  fromEntityType: varchar("fromEntityType", { length: 64 }).notNull(),
  fromEntityId: integer("fromEntityId").notNull(),
  fromEntitySlug: varchar("fromEntitySlug", { length: 255 }),
  toEntityType: varchar("toEntityType", { length: 64 }).notNull(),
  toEntityId: integer("toEntityId").notNull(),
  toEntitySlug: varchar("toEntitySlug", { length: 255 }),
  relationshipType: varchar("relationshipType", { length: 64 }).notNull().default("related_to"),
  weight: integer("weight").notNull().default(50),
  isDirectional: boolean("isDirectional").notNull().default(true),
  notes: text("notes"),
  sourceId: integer("sourceId").references(() => govSources.id, { onDelete: "set null" }),
  createdById: integer("createdById"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GovSourceRow = typeof govSources.$inferSelect;
export type GovEvidenceRow = typeof govEvidence.$inferSelect;
export type GovVersionRow = typeof govVersions.$inferSelect;
export type GovVerificationMetadataRow = typeof govVerificationMetadata.$inferSelect;
export type GovVerificationHistoryRow = typeof govVerificationHistory.$inferSelect;
export type GovEditorialTaskRow = typeof govEditorialTasks.$inferSelect;
export type GovAuditTrailRow = typeof govAuditTrail.$inferSelect;
export type GovQualityScoreRow = typeof govQualityScores.$inferSelect;
export type GovChangeFlagRow = typeof govChangeFlags.$inferSelect;
export type GovImportJobRow = typeof govImportJobs.$inferSelect;
export type GovKnowledgeEdgeRow = typeof govKnowledgeEdges.$inferSelect;

export type OpsEntityStatusRow = typeof opsEntityStatus.$inferSelect;
export type OpsStatusHistoryRow = typeof opsStatusHistory.$inferSelect;
export type OpsSignalRow = typeof opsSignals.$inferSelect;
export type OpsServicePerformanceRow = typeof opsServicePerformance.$inferSelect;
export type OpsQualityScoreRow = typeof opsQualityScores.$inferSelect;
export type OpsCitizenExperienceRow = typeof opsCitizenExperiences.$inferSelect;
export type OpsChangeIntelligenceRow = typeof opsChangeIntelligence.$inferSelect;
export type OpsRecommendationRow = typeof opsRecommendations.$inferSelect;
export type OpsAnalyticsSnapshotRow = typeof opsAnalyticsSnapshots.$inferSelect;
export type OpsAiLearningEventRow = typeof opsAiLearningEvents.$inferSelect;
export type OpsAiModelPerformanceRow = typeof opsAiModelPerformance.$inferSelect;
export type PcpConfigRow = typeof pcpConfig.$inferSelect;
export type PcpConfigHistoryRow = typeof pcpConfigHistory.$inferSelect;
export type PcpFeatureFlagRow = typeof pcpFeatureFlags.$inferSelect;
export type PcpFlagHistoryRow = typeof pcpFlagHistory.$inferSelect;
export type PcpKillSwitchRow = typeof pcpKillSwitches.$inferSelect;
export type PcpAnnouncementRow = typeof pcpAnnouncements.$inferSelect;
export type PcpExperimentRow = typeof pcpExperiments.$inferSelect;
export type PcpExperimentVariantRow = typeof pcpExperimentVariants.$inferSelect;
export type PcpExperimentEventRow = typeof pcpExperimentEvents.$inferSelect;

// ─── Universal Decision & Rules Engine (Deferred Work Audit remediation,
// Phase 2) ───────────────────────────────────────────────────────────────
// server/routers/udre.ts was built against a SQLite/libSQL-style driver API
// ((db as any).get/.all/.run, "?" placeholders) that does not exist on this
// app's real Postgres client (drizzle-orm/node-postgres) -- every call
// silently no-opped instead of throwing, and none of these 11 tables ever
// existed either. Provisioned here for the first time, matching the shapes
// udre.ts's own raw SQL and shared/udre.ts's exported types already assume.
export const udreDecisions = pgTable("udre_decisions", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 32 }).notNull(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  priority: integer("priority").notNull().default(50),
  status: varchar("status", { length: 16 }).notNull().default("draft"),
  applicableLaws: json("applicableLaws"),
  applicableWorkflows: json("applicableWorkflows"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const udreRules = pgTable("udre_rules", {
  id: serial("id").primaryKey(),
  decisionId: integer("decisionId").notNull().references(() => udreDecisions.id, { onDelete: "cascade" }),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  purpose: text("purpose"),
  decisionType: varchar("decisionType", { length: 32 }).notNull().default("boolean"),
  priority: integer("priority").notNull().default(50),
  explanation: text("explanation"),
  explanationSw: text("explanationSw"),
  exceptionConditions: json("exceptionConditions"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const udreConditionGroups = pgTable("udre_condition_groups", {
  id: serial("id").primaryKey(),
  ruleId: integer("ruleId").notNull().references(() => udreRules.id, { onDelete: "cascade" }),
  logicalOperator: varchar("logicalOperator", { length: 8 }).notNull().default("AND"),
  groupOrder: integer("groupOrder").notNull().default(0),
  parentGroupId: integer("parentGroupId").references((): AnyPgColumn => udreConditionGroups.id, { onDelete: "cascade" }),
  isActive: boolean("isActive").notNull().default(true),
});

export const udreConditions = pgTable("udre_conditions", {
  id: serial("id").primaryKey(),
  groupId: integer("groupId").notNull().references(() => udreConditionGroups.id, { onDelete: "cascade" }),
  inputSlug: varchar("inputSlug", { length: 128 }).notNull(),
  operator: varchar("operator", { length: 32 }).notNull(),
  value: text("value"),
  valueType: varchar("valueType", { length: 16 }).notNull().default("literal"),
  explanation: text("explanation"),
  isActive: boolean("isActive").notNull().default(true),
});

export const udreActions = pgTable("udre_actions", {
  id: serial("id").primaryKey(),
  ruleId: integer("ruleId").notNull().references(() => udreRules.id, { onDelete: "cascade" }),
  actionType: varchar("actionType", { length: 32 }).notNull(),
  actionOrder: integer("actionOrder").notNull().default(0),
  parameters: json("parameters"),
  outputVariable: varchar("outputVariable", { length: 128 }),
  isActive: boolean("isActive").notNull().default(true),
});

export const udreExecutions = pgTable("udre_executions", {
  id: serial("id").primaryKey(),
  sessionHash: varchar("sessionHash", { length: 255 }),
  decisionSlug: varchar("decisionSlug", { length: 255 }).notNull(),
  inputSnapshot: json("inputSnapshot"),
  rulesEvaluated: json("rulesEvaluated"),
  conditionsEvaluated: json("conditionsEvaluated"),
  actionsTriggered: json("actionsTriggered"),
  outputSummary: json("outputSummary"),
  explanation: text("explanation"),
  alternativePaths: json("alternativePaths"),
  confidenceScore: integer("confidenceScore"),
  executionTimeMs: integer("executionTimeMs"),
  fromCache: boolean("fromCache").notNull().default(false),
  offlineExecution: boolean("offlineExecution").notNull().default(false),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const udreEmergencyRules = pgTable("udre_emergency_rules", {
  id: serial("id").primaryKey(),
  emergencyType: varchar("emergencyType", { length: 32 }).notNull(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  priority: integer("priority").notNull().default(50),
  immediateActions: json("immediateActions"),
  primaryContacts: json("primaryContacts"),
  nearestFacilityType: varchar("nearestFacilityType", { length: 64 }),
  alternativeFacilityType: varchar("alternativeFacilityType", { length: 64 }),
  escalationPath: json("escalationPath"),
  safetyProtocol: json("safetyProtocol"),
  evidenceGuidance: json("evidenceGuidance"),
  recoveryWorkflowSlug: varchar("recoveryWorkflowSlug", { length: 255 }),
  caseTrackingEnabled: boolean("caseTrackingEnabled").notNull().default(false),
  offlineAvailable: boolean("offlineAvailable").notNull().default(true),
  isActive: boolean("isActive").notNull().default(true),
});

export const udreJourneyPlans = pgTable("udre_journey_plans", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  triggerDecisionSlug: varchar("triggerDecisionSlug", { length: 255 }),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  domainSlug: varchar("domainSlug", { length: 128 }),
  targetPersonaType: varchar("targetPersonaType", { length: 32 }),
  estimatedDurationDays: integer("estimatedDurationDays"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const udreJourneySteps = pgTable("udre_journey_steps", {
  id: serial("id").primaryKey(),
  journeyPlanId: integer("journeyPlanId").notNull().references(() => udreJourneyPlans.id, { onDelete: "cascade" }),
  stepOrder: integer("stepOrder").notNull(),
  stepType: varchar("stepType", { length: 32 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  decisionSlug: varchar("decisionSlug", { length: 255 }),
  workflowSlug: varchar("workflowSlug", { length: 255 }),
  isOptional: boolean("isOptional").notNull().default(false),
  branchCondition: json("branchCondition"),
  onCompleteDecision: varchar("onCompleteDecision", { length: 255 }),
  onBlockDecision: varchar("onBlockDecision", { length: 255 }),
  estimatedDurationDays: integer("estimatedDurationDays"),
  isActive: boolean("isActive").notNull().default(true),
});

export const udreInputs = pgTable("udre_inputs", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  inputType: varchar("inputType", { length: 32 }).notNull(),
  dataType: varchar("dataType", { length: 16 }),
  description: text("description"),
  isActive: boolean("isActive").notNull().default(true),
});

export const udreConflictLog = pgTable("udre_conflict_log", {
  id: serial("id").primaryKey(),
  conflictType: varchar("conflictType", { length: 32 }).notNull(),
  ruleSlugA: varchar("ruleSlugA", { length: 255 }).notNull(),
  ruleSlugB: varchar("ruleSlugB", { length: 255 }),
  description: text("description"),
  severity: varchar("severity", { length: 16 }).notNull().default("info"),
  detectedAt: timestamp("detectedAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
  resolvedById: integer("resolvedById"),
});

export type UdreDecisionRow = typeof udreDecisions.$inferSelect;
export type UdreRuleRow = typeof udreRules.$inferSelect;
export type UdreConditionGroupRow = typeof udreConditionGroups.$inferSelect;
export type UdreConditionRow = typeof udreConditions.$inferSelect;
export type UdreActionRow = typeof udreActions.$inferSelect;
export type UdreExecutionRow = typeof udreExecutions.$inferSelect;
export type UdreEmergencyRuleRow = typeof udreEmergencyRules.$inferSelect;
export type UdreJourneyPlanRow = typeof udreJourneyPlans.$inferSelect;
export type UdreJourneyStepRow = typeof udreJourneySteps.$inferSelect;
export type UdreInputRow = typeof udreInputs.$inferSelect;
export type UdreConflictLogRow = typeof udreConflictLog.$inferSelect;

// ─── Organization Intelligence Center — Decisions & Organizational Memory ──────
// The one genuinely new OIC capability (master directive §15): a real
// decision journal per organization, not fabricated intelligence. Every
// row is something a real authorized OIC user actually typed -- HAKI never
// infers or invents a decision. organizationId is business_profiles.id,
// matching the convention every other OIC procedure already uses.
export const oicDecisions = pgTable("oic_decisions", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull(),
  createdByUserId: integer("createdByUserId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  reason: text("reason").notNull(),
  supportingEvidence: text("supportingEvidence"),
  actionTaken: text("actionTaken"),
  expectedOutcome: text("expectedOutcome"),
  actualOutcome: text("actualOutcome"),
  lessons: text("lessons"),
  status: varchar("status", { length: 32 }).notNull().default("open"), // "open" | "outcome_recorded"
  decidedAt: timestamp("decidedAt").defaultNow().notNull(),
  outcomeRecordedAt: timestamp("outcomeRecordedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type OicDecision = typeof oicDecisions.$inferSelect;
export type InsertOicDecision = typeof oicDecisions.$inferInsert;

// ─── Advertisements — rotating advertiser-board slots ──────────────────────────
// Backs AdBoardRotator.tsx (the /watch/:slug advertiser board) and, later,
// TopStrip.tsx if it grows past a single clip. isDemo follows this
// codebase's existing convention (civic_polls.isDemo, consultations.isDemo)
// for distinguishing seed/example rows from real paid placements -- there
// are zero real paid placements today, so every row currently seeded is
// isDemo=true, and the frontend discloses that honestly rather than
// presenting them as live campaigns.
export const advertisements = pgTable("advertisements", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"), // nullable -- omitted, never guessed, when not genuinely known
  href: text("href").notNull(),
  isExternal: boolean("isExternal").notNull().default(true),
  videoUrl: text("videoUrl"), // nullable -- falls back to the shared default clip client-side when absent; also the real custom-creative slot for paid advertisers
  accentColor: varchar("accentColor", { length: 64 }), // a Tailwind gradient-stop class list, not a third-party brand color
  displayOrder: integer("displayOrder").notNull().default(0),
  isActive: boolean("isActive").notNull().default(true),
  isDemo: boolean("isDemo").notNull().default(true),
  clickCount: integer("clickCount").notNull().default(0),
  // Real paid-plan state -- set only by a completed advertisement_payments
  // row (see below), never by the client directly.
  planTier: varchar("planTier", { length: 16 }).notNull().default("free"), // "free" | "sponsored"
  sponsoredUntil: timestamp("sponsoredUntil"), // nullable; null unless planTier="sponsored"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Advertisement = typeof advertisements.$inferSelect;
export type InsertAdvertisement = typeof advertisements.$inferInsert;

// ─── Advertisement Plans, Coupons & Payments — real paid placements ────────────
// Backs the real M-Pesa (Daraja STK Push) + Stripe Checkout integration in
// server/payments/. A plan's price is admin-configurable data, not a
// hardcoded business decision baked into code. A coupon can discount a plan
// down to (and including) 0 -- a 100%-off coupon is a genuine, standard
// e-commerce pattern (free trial / test code), not a fake payment bypass:
// the checkout flow is real, the amount due is legitimately zero, so no
// gateway call is needed to "complete" it, same as any real system.
export const advertisementPlans = pgTable("advertisement_plans", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  priceKes: integer("priceKes").notNull(), // whole KES, matches M-Pesa's integer-shilling requirement
  priceUsd: decimal("priceUsd", { precision: 10, scale: 2 }), // nullable -- only needed if/when Stripe is priced separately
  durationDays: integer("durationDays").notNull(),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AdvertisementPlan = typeof advertisementPlans.$inferSelect;

export const advertisementCoupons = pgTable("advertisement_coupons", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  discountPercent: integer("discountPercent").notNull(), // 1-100
  maxRedemptions: integer("maxRedemptions"), // nullable = unlimited
  timesRedeemed: integer("timesRedeemed").notNull().default(0),
  expiresAt: timestamp("expiresAt"), // nullable = never
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AdvertisementCoupon = typeof advertisementCoupons.$inferSelect;

export const advertisementPayments = pgTable("advertisement_payments", {
  id: serial("id").primaryKey(),
  advertisementId: integer("advertisementId").notNull(),
  planId: integer("planId").notNull(),
  couponId: integer("couponId"), // nullable
  provider: varchar("provider", { length: 16 }).notNull(), // "mpesa" | "stripe" | "coupon" (coupon = $0, no gateway involved)
  amountKes: integer("amountKes").notNull(), // final amount actually due, after any coupon discount
  status: varchar("status", { length: 16 }).notNull().default("pending"), // "pending" | "completed" | "failed"
  providerReference: text("providerReference"), // M-Pesa CheckoutRequestID or Stripe Checkout Session ID; null for pure-coupon payments
  phoneNumber: varchar("phoneNumber", { length: 20 }), // M-Pesa only
  failureReason: text("failureReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type AdvertisementPayment = typeof advertisementPayments.$inferSelect;
export type InsertAdvertisementPayment = typeof advertisementPayments.$inferInsert;
