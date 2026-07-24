import {
  serial,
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
  primaryKey,
  unique,
} from "drizzle-orm/pg-core";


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
  label: text("label").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  description: text("description").notNull(),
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
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  acronym: varchar("acronym", { length: 32 }),
  orgType: text("orgType").notNull().default("government"), // "government" | "private" | "ngo" | ...
  description: text("description"),
  registrationNumber: varchar("registrationNumber", { length: 128 }),
  status: text("status").notNull().default("active"), // "active" | "suspended" | "dissolved"
  website: text("website"),
  logoUrl: text("logoUrl"),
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
  verificationStatus: text("verificationStatus").notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: integer("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type CKMServiceRow = typeof ckmServices.$inferSelect;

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
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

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
}, (table) => ({
  uqNoticeUser: unique("uq_notice_user").on(table.noticeId, table.userId),
}));

export const noticeSaves = pgTable("notice_saves", {
  id: serial("id").primaryKey(),
  noticeId: integer("noticeId").notNull(),
  userId: integer("userId").notNull(),
  savedAt: timestamp("savedAt").defaultNow(),
}, (table) => ({
  uqNoticeSave: unique("uq_notice_save").on(table.noticeId, table.userId),
}));



export const noticeSubscriptions = pgTable("notice_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  sourceId: integer("sourceId"), // NULL = all sources
  category: varchar("category", { length: 64 }), // NULL = all categories
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NoticeSubscription = typeof noticeSubscriptions.$inferSelect;
export type InsertNoticeSubscription = typeof noticeSubscriptions.$inferInsert;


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

// ─── Community Pulse & Participation ──────────────────────────────────────────
export const consultations = pgTable("consultations", {
  id: serial("id").primaryKey(),
  creatorId: integer("creatorId").notNull(),
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  description: text("description"),
  mode: text("mode").notNull().default("community_pulse"), // "community_pulse" | "official_consultation"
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
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  institutionType: text("institutionType").notNull().default("other"), // "ministry" | "state_agency" | "regulatory_body" | "county_government" | "judiciary" | "other"
  description: text("description"),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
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

// ─── Verified Business Directory ─────────────────────────────────────────────
export const businessProfiles = pgTable("business_profiles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  tradingName: varchar("tradingName", { length: 255 }),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  category: varchar("category", { length: 128 }).notNull(),
  area: varchar("area", { length: 128 }).notNull(),
  description: text("description"),
  operatingHours: varchar("operatingHours", { length: 255 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  contactPhone: varchar("contactPhone", { length: 32 }),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  accessibilityInfo: text("accessibilityInfo"),
  claimedByUserId: integer("claimedByUserId"),
  claimStatus: text("claimStatus").notNull().default("unclaimed"), // "unclaimed" | "pending" | "claimed" | "verified"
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
  offeringName: varchar("offeringName", { length: 255 }).notNull(),
  description: text("description"),
  priceRangeLabel: varchar("priceRangeLabel", { length: 128 }),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const businessFeedback = pgTable("business_feedback", {
  id: serial("id").primaryKey(),
  businessProfileId: integer("businessProfileId").notNull(),
  submittedByUserId: integer("submittedByUserId"),
  experienceType: text("experienceType").notNull().default("neutral"), // "positive" | "neutral" | "negative" | "question"
  feedbackText: text("feedbackText").notNull(),
  isPrivateToBusinessOnly: boolean("isPrivateToBusinessOnly").notNull().default(true),
  isAnonymous: boolean("isAnonymous").notNull().default(false),
  moderationStatus: text("moderationStatus").notNull().default("pending"), // "pending" | "approved" | "rejected"
  submittedAt: timestamp("submittedAt").defaultNow(),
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
export type BusinessFeedback = typeof businessFeedback.$inferSelect;

// ─── Accessibility & Inclusion ───────────────────────────────────────────────
export const accessibilityReports = pgTable("accessibility_reports", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  targetType: text("targetType").notNull(), // "physical_location" | "digital_service" | "journey_step" | "other"
  targetId: integer("targetId").notNull(),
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

// ─── Phase 13: Analytics & Reporting ──────────────────────────────────────────
export const analyticsEvents = pgTable("analytics_events", {
  id: serial("id").primaryKey(),
  userId: integer("userId"),
  sessionId: varchar("sessionId", { length: 128 }),
  // "page_view" | "journey_start" | "journey_complete" | "search" | "report_filed" | "resource_viewed"
  eventType: varchar("eventType", { length: 64 }).notNull(),
  // "journey" | "resource" | "institution" | "consultation" | "notice" | "business"
  entityType: varchar("entityType", { length: 64 }),
  entityId: integer("entityId"),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type AnalyticsEventRow = typeof analyticsEvents.$inferSelect;

export const reportSnapshots = pgTable("report_snapshots", {
  id: serial("id").primaryKey(),
  // "weekly_summary" | "journey_completion" | "search_trends" | "engagement"
  reportType: varchar("reportType", { length: 64 }).notNull(),
  periodStart: date("periodStart").notNull(),
  periodEnd: date("periodEnd").notNull(),
  data: json("data").notNull(),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
});
export type ReportSnapshotRow = typeof reportSnapshots.$inferSelect;
