import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  json,
  boolean,
  float,
  decimal,
  date,
  primaryKey,
} from "drizzle-orm/mysql-core";

// ─── Core Users ────────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  // Profile fields
  county: varchar("county", { length: 100 }),
  lifeStage: varchar("lifeStage", { length: 64 }),
  preferredLanguage: varchar("preferredLanguage", { length: 16 }).default("en"),
  phoneNumber: varchar("phoneNumber", { length: 20 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Household Members & Delegated Access ──────────────────────────────────────
export const householdMembers = mysqlTable("household_members", {
  id: int("id").autoincrement().primaryKey(),
  ownerId: int("ownerId").notNull(), // the account holder
  memberName: text("memberName").notNull(),
  relationship: varchar("relationship", { length: 64 }).notNull(), // spouse, child, parent, sibling, ward, etc.
  dateOfBirth: varchar("dateOfBirth", { length: 20 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HouseholdMember = typeof householdMembers.$inferSelect;

export const delegations = mysqlTable("delegations", {
  id: int("id").autoincrement().primaryKey(),
  delegatorId: int("delegatorId").notNull(), // person being acted for
  delegateId: int("delegateId").notNull(), // person acting on their behalf
  scope: json("scope").$type<string[]>().notNull(), // ["all"] or ["healthcare","legal"]
  expiresAt: timestamp("expiresAt"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Journey Templates (Knowledge Base) ────────────────────────────────────────
export const journeyTemplates = mysqlTable("journey_templates", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  title: text("title").notNull(),
  domain: varchar("domain", { length: 64 }).notNull(), // government, legal, healthcare, etc.
  situationTriggers: json("situationTriggers").$type<string[]>().notNull(), // keywords/phrases
  description: text("description").notNull(),
  jurisdiction: varchar("jurisdiction", { length: 64 }).default("KE").notNull(),
  estimatedDays: int("estimatedDays"),
  complexity: mysqlEnum("complexity", ["simple", "moderate", "complex"]).default("moderate"),
  tags: json("tags").$type<string[]>(),
  isActive: boolean("isActive").default(true).notNull(),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  verifiedBy: text("verifiedBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type JourneyTemplate = typeof journeyTemplates.$inferSelect;

// ─── Journey Nodes (Action Steps within a Template) ────────────────────────────
export const journeyNodes = mysqlTable("journey_nodes", {
  id: int("id").autoincrement().primaryKey(),
  templateId: int("templateId").notNull(),
  stepNumber: int("stepNumber").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  institution: text("institution").notNull(), // e.g. "Huduma Centre, Nairobi"
  institutionType: varchar("institutionType", { length: 64 }), // government, court, hospital, etc.
  requiredDocuments: json("requiredDocuments").$type<string[]>().notNull(),
  fees: json("fees").$type<{ label: string; amount: string; currency: string }[]>(),
  estimatedDays: int("estimatedDays"),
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
  verificationTier: mysqlEnum("verificationTier", ["official", "verified", "community", "unverified"]).default("verified"),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  // Branching
  isBranchPoint: boolean("isBranchPoint").default(false),
  branchCondition: text("branchCondition"), // e.g. "born_in_hospital"
  nextNodeIds: json("nextNodeIds").$type<number[]>(), // for graph traversal
  isOptional: boolean("isOptional").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type JourneyNode = typeof journeyNodes.$inferSelect;

// ─── Active Journey Instances (User's in-progress journeys) ────────────────────
export const activeJourneys = mysqlTable("active_journeys", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  forMemberId: int("forMemberId"), // null = for self, set = for household member
  templateId: int("templateId").notNull(),
  resumeCode: varchar("resumeCode", { length: 8 }).notNull().unique(), // short human-readable code
  // State machine
  state: mysqlEnum("state", [
    "S0_ENTRY",
    "S1_INTAKE",
    "S1A_DISAMBIGUATION",
    "S1B_NO_COVERAGE",
    "S2_JOURNEY_PRESENTED",
    "S2A_DECISION_POINT",
    "S3_ACTION_IN_PROGRESS",
    "S3A_BLOCKED",
    "S4_ACTION_COMPLETE",
    "S5_JOURNEY_COMPLETE",
    "S6_EMERGENCY",
    "S7_HUMAN_HANDOFF",
    "S8_FEEDBACK",
  ]).default("S2_JOURNEY_PRESENTED").notNull(),
  currentNodeId: int("currentNodeId"),
  situationText: text("situationText"), // what the user originally typed
  userAnswers: json("userAnswers").$type<Record<string, string>>(), // disambiguation answers
  notes: text("notes"),
  isActive: boolean("isActive").default(true).notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ActiveJourney = typeof activeJourneys.$inferSelect;

// ─── Action Completions (which steps a user has done) ──────────────────────────
export const actionCompletions = mysqlTable("action_completions", {
  id: int("id").autoincrement().primaryKey(),
  journeyId: int("journeyId").notNull(),
  nodeId: int("nodeId").notNull(),
  userId: int("userId").notNull(),
  completedAt: timestamp("completedAt").defaultNow().notNull(),
  notes: text("notes"),
  wasBlocked: boolean("wasBlocked").default(false),
  blockReason: text("blockReason"),
});

// ─── Opportunities (Grants, Scholarships, Tenders, Funding) ────────────────────
export const opportunities = mysqlTable("opportunities", {
  id: int("id").autoincrement().primaryKey(),
  title: text("title").notNull(),
  type: mysqlEnum("type", ["grant", "scholarship", "tender", "loan", "fellowship", "award"]).notNull(),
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Opportunity = typeof opportunities.$inferSelect;

// ─── Conversation History (AI chat turns) ──────────────────────────────────────
export const conversationMessages = mysqlTable("conversation_messages", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  role: mysqlEnum("role", ["user", "assistant", "system"]).notNull(),
  content: text("content").notNull(),
  turnType: varchar("turnType", { length: 32 }), // acknowledge, disambiguate, inform, sequence, decision, honest_gap, emergency
  groundingRef: text("groundingRef"), // reference to knowledge source
  journeyId: int("journeyId"), // if this turn is part of a journey
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Feedback & Corrections ────────────────────────────────────────────────────
export const feedback = mysqlTable("feedback", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  journeyId: int("journeyId"),
  nodeId: int("nodeId"),
  type: mysqlEnum("type", ["correction", "outdated", "helpful", "unclear", "other"]).notNull(),
  message: text("message").notNull(),
  status: mysqlEnum("status", ["open", "reviewed", "resolved"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Verification Requests (Admin Knowledge Freshness) ───────────────────────
export const verificationRequests = mysqlTable("verification_requests", {
  id: int("id").autoincrement().primaryKey(),
  nodeId: int("nodeId"), // null = template-level
  templateId: int("templateId"),
  requestedBy: int("requestedBy").notNull(), // userId
  assignedTo: int("assignedTo"), // userId of reviewer
  priority: mysqlEnum("priority", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  status: mysqlEnum("status", ["open", "in_review", "resolved", "dismissed"]).default("open").notNull(),
  notes: text("notes"), // what needs checking
  resolvedNotes: text("resolvedNotes"),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VerificationRequest = typeof verificationRequests.$inferSelect;

// ─── Institution County Offices ─────────────────────────────────────────────────
export const institutionCountyOffices = mysqlTable("institution_county_offices", {
  id: int("id").autoincrement().primaryKey(),
  // Link to a canonical institution name (matches journeyNodes.institution)
  institutionKey: varchar("institutionKey", { length: 128 }).notNull(), // e.g. "sha", "kra", "civil_registration"
  institutionName: text("institutionName").notNull(),                   // display name
  county: varchar("county", { length: 100 }).notNull(),                 // e.g. "Nairobi", "Mombasa"
  officeAddress: text("officeAddress"),
  phoneNumber: text("phoneNumber"),
  altPhoneNumber: text("altPhoneNumber"),
  officeHours: text("officeHours"),                                      // e.g. "8:00 AM – 5:00 PM"
  trafficLevel: mysqlEnum("trafficLevel", ["low", "moderate", "high", "very_high"]).default("moderate"),
  avgWaitMinutes: int("avgWaitMinutes"),
  serviceRate: int("serviceRate"),                                       // percentage 0-100
  bestTimeToVisit: text("bestTimeToVisit"),
  peakHours: text("peakHours"),
  isHeadOffice: boolean("isHeadOffice").default(false).notNull(),
  website: text("website"),
  notes: text("notes"),
  lastVerifiedAt: timestamp("lastVerifiedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InstitutionCountyOffice = typeof institutionCountyOffices.$inferSelect;

// ─── Emergency Contacts (Kenya-specific) ───────────────────────────────────────
export const emergencyContacts = mysqlTable("emergency_contacts", {
  id: int("id").autoincrement().primaryKey(),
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
// Replaces all hardcoded domain/category arrays in the frontend.
// New categories, workflows, countries, and organisations can be added via
// admin UI or seed scripts without touching application code.
export const taxonomyCategories = mysqlTable("taxonomy_categories", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  parentSlug: varchar("parentSlug", { length: 128 }), // NULL = top-level
  jurisdiction: varchar("jurisdiction", { length: 8 }).notNull().default("KE"),
  label: text("label").notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 64 }).notNull().default("compass"),
  colorToken: varchar("colorToken", { length: 64 }).notNull().default("blue"),
  sortOrder: int("sortOrder").notNull().default(0),
  isPinned: boolean("isPinned").notNull().default(false),
  isActive: boolean("isActive").notNull().default(true),
  exampleQuery: text("exampleQuery"), // example situation string for AI routing
  journeyDomain: varchar("journeyDomain", { length: 64 }), // maps to journey_templates.domain
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TaxonomyCategory = typeof taxonomyCategories.$inferSelect;
export type InsertTaxonomyCategory = typeof taxonomyCategories.$inferInsert;

// ─── Taxonomy User Recents ────────────────────────────────────────────────────
export const taxonomyUserRecents = mysqlTable("taxonomy_user_recents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  categorySlug: varchar("categorySlug", { length: 128 }).notNull(),
  accessedAt: timestamp("accessedAt").defaultNow().onUpdateNow().notNull(),
});

export type TaxonomyUserRecent = typeof taxonomyUserRecents.$inferSelect;

// ─── Taxonomy User Pins ───────────────────────────────────────────────────────
export const taxonomyUserPins = mysqlTable("taxonomy_user_pins", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  categorySlug: varchar("categorySlug", { length: 128 }).notNull(),
  pinnedAt: timestamp("pinnedAt").defaultNow().notNull(),
});

export type TaxonomyUserPin = typeof taxonomyUserPins.$inferSelect;

// ═══════════════════════════════════════════════════════════════════════════════
// CKM FOUNDATION TABLES — Canonical Knowledge Model v1.0
// ═══════════════════════════════════════════════════════════════════════════════

// ─── CKM Jurisdictions ────────────────────────────────────────────────────────
export const ckmJurisdictions = mysqlTable("ckm_jurisdictions", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 16 }).notNull().unique(),
  name: text("name").notNull(),
  type: mysqlEnum("type", ["country", "state", "county", "municipality", "district"]).notNull().default("country"),
  parentCode: varchar("parentCode", { length: 16 }),
  currency: varchar("currency", { length: 8 }).notNull().default("KES"),
  languages: text("languages").notNull().default('["en"]'),
  timezone: varchar("timezone", { length: 64 }).notNull().default("Africa/Nairobi"),
  isPlatformActive: boolean("isPlatformActive").notNull().default(true),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMJurisdictionRow = typeof ckmJurisdictions.$inferSelect;

// ─── CKM Organisations ────────────────────────────────────────────────────────
export const ckmOrganisations = mysqlTable("ckm_organisations", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  acronym: varchar("acronym", { length: 32 }),
  orgType: mysqlEnum("orgType", ["government", "private", "ngo", "healthcare", "judicial", "educational", "financial", "utility", "police", "huduma", "professional"]).notNull().default("government"),
  description: text("description"),
  registrationNumber: varchar("registrationNumber", { length: 128 }),
  status: mysqlEnum("status", ["active", "suspended", "dissolved"]).notNull().default("active"),
  website: text("website"),
  logoUrl: text("logoUrl"),
  parentOrganisationId: int("parentOrganisationId"),
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "unverified", "stale", "critical"]).notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMOrganisationRow = typeof ckmOrganisations.$inferSelect;
export type InsertCKMOrganisation = typeof ckmOrganisations.$inferInsert;

// ─── CKM Locations ────────────────────────────────────────────────────────────
export const ckmLocations = mysqlTable("ckm_locations", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  locationType: mysqlEnum("locationType", ["office", "hospital", "court", "police_station", "school", "bank", "utility", "huduma_centre", "ngo", "other"]).notNull().default("office"),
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
  organisationId: int("organisationId"),
  googleMapsUrl: text("googleMapsUrl"),
  offlineDirections: text("offlineDirections"),
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "unverified", "stale", "critical"]).notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMLocationRow = typeof ckmLocations.$inferSelect;
export type InsertCKMLocation = typeof ckmLocations.$inferInsert;

// ─── CKM Contacts ─────────────────────────────────────────────────────────────
export const ckmContacts = mysqlTable("ckm_contacts", {
  id: int("id").autoincrement().primaryKey(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  contactType: mysqlEnum("contactType", ["phone", "whatsapp", "sms", "email", "website", "social"]).notNull().default("phone"),
  value: text("value").notNull(),
  label: text("label"),
  isTollFree: boolean("isTollFree").notNull().default(false),
  isEmergency: boolean("isEmergency").notNull().default(false),
  operatingHours: text("operatingHours"),
  responseStatus: mysqlEnum("responseStatus", ["live", "delayed", "unavailable"]).notNull().default("live"),
  isPreferred: boolean("isPreferred").notNull().default(false),
  lastConfirmedAt: timestamp("lastConfirmedAt"),
  verifiedBy: text("verifiedBy"),
  organisationId: int("organisationId"),
  locationId: int("locationId"),
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "unverified", "stale", "critical"]).notNull().default("unverified"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMContactRow = typeof ckmContacts.$inferSelect;
export type InsertCKMContact = typeof ckmContacts.$inferInsert;

// ─── CKM Laws ─────────────────────────────────────────────────────────────────
export const ckmLaws = mysqlTable("ckm_laws", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  title: text("title").notNull(),
  citation: varchar("citation", { length: 256 }).notNull(),
  lawType: mysqlEnum("lawType", ["act", "regulation", "policy", "constitution", "treaty", "bylaw"]).notNull().default("act"),
  effectiveDate: date("effectiveDate"),
  status: mysqlEnum("status", ["active", "repealed", "amended", "superseded"]).notNull().default("active"),
  summary: text("summary").notNull(),
  fullTextUrl: text("fullTextUrl"),
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "unverified", "stale", "critical"]).notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMLawRow = typeof ckmLaws.$inferSelect;
export type InsertCKMLaw = typeof ckmLaws.$inferInsert;

// ─── CKM Workflows ────────────────────────────────────────────────────────────
export const ckmWorkflows = mysqlTable("ckm_workflows", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  title: text("title").notNull(),
  situation: text("situation").notNull(),
  purpose: text("purpose").notNull(),
  eligibility: text("eligibility"),
  estimatedDays: int("estimatedDays"),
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
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "unverified", "stale", "critical"]).notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMWorkflowRow = typeof ckmWorkflows.$inferSelect;
export type InsertCKMWorkflow = typeof ckmWorkflows.$inferInsert;

// ─── CKM Workflow Steps ───────────────────────────────────────────────────────
export const ckmWorkflowSteps = mysqlTable("ckm_workflow_steps", {
  id: int("id").autoincrement().primaryKey(),
  workflowId: int("workflowId").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  stepOrder: int("stepOrder").notNull().default(0),
  isMandatory: boolean("isMandatory").notNull().default(true),
  actionType: mysqlEnum("actionType", ["submit", "pay", "attend", "wait", "download", "upload", "call", "online"]).notNull().default("submit"),
  timeEstimate: varchar("timeEstimate", { length: 128 }),
  institution: text("institution"),
  requiredDocumentsJson: json("requiredDocumentsJson"),
  feesJson: json("feesJson"),
  commonFailures: json("commonFailures"),
  officialUrl: text("officialUrl"),
  provenanceSource: text("provenanceSource"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMWorkflowStepRow = typeof ckmWorkflowSteps.$inferSelect;

// ─── CKM Services ─────────────────────────────────────────────────────────────
export const ckmServices = mysqlTable("ckm_services", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  description: text("description"),
  serviceType: mysqlEnum("serviceType", ["administrative", "healthcare", "legal", "financial", "educational", "utility"]).notNull().default("administrative"),
  availability: mysqlEnum("availability", ["available", "suspended", "seasonal"]).notNull().default("available"),
  organisationId: int("organisationId"),
  workflowId: int("workflowId"),
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "unverified", "stale", "critical"]).notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMServiceRow = typeof ckmServices.$inferSelect;

// ─── CKM Life Events ──────────────────────────────────────────────────────────
export const ckmLifeEvents = mysqlTable("ckm_life_events", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: text("name").notNull(),
  description: text("description"),
  urgency: mysqlEnum("urgency", ["immediate", "within_30_days", "within_90_days", "anytime"]).notNull().default("anytime"),
  icon: varchar("icon", { length: 64 }),
  relatedWorkflowIds: json("relatedWorkflowIds"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMLifeEventRow = typeof ckmLifeEvents.$inferSelect;

// ─── CKM Knowledge Articles ───────────────────────────────────────────────────
export const ckmKnowledgeArticles = mysqlTable("ckm_knowledge_articles", {
  id: int("id").autoincrement().primaryKey(),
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
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "unverified", "stale", "critical"]).notNull().default("unverified"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMKnowledgeArticleRow = typeof ckmKnowledgeArticles.$inferSelect;

// ─── CKM Offline Packs ────────────────────────────────────────────────────────
export const ckmOfflinePacks = mysqlTable("ckm_offline_packs", {
  id: int("id").autoincrement().primaryKey(),
  version: varchar("version", { length: 32 }).notNull(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  sizeKb: int("sizeKb").notNull().default(0),
  includedWorkflowIds: json("includedWorkflowIds"),
  includedEmergencyIds: json("includedEmergencyIds"),
  includedContactIds: json("includedContactIds"),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMOfflinePackRow = typeof ckmOfflinePacks.$inferSelect;

// ─── CKM Administrative Areas ─────────────────────────────────────────────────
export const ckmAdministrativeAreas = mysqlTable("ckm_administrative_areas", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  name: varchar("name", { length: 255 }).notNull(),
  areaType: mysqlEnum("areaType", ["country", "county", "district", "ward", "constituency", "city", "town"]).notNull().default("county"),
  parentSlug: varchar("parentSlug", { length: 128 }),
  code: varchar("code", { length: 32 }),
  population: int("population"),
  lat: decimal("lat", { precision: 10, scale: 7 }),
  lng: decimal("lng", { precision: 10, scale: 7 }),
  translations: json("translations"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMAdministrativeAreaRow = typeof ckmAdministrativeAreas.$inferSelect;

// ─── CKM Cases ────────────────────────────────────────────────────────────────
export const ckmCases = mysqlTable("ckm_cases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  workflowId: int("workflowId"),
  workflowSlug: varchar("workflowSlug", { length: 128 }),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  status: mysqlEnum("status", ["not_started", "in_progress", "blocked", "completed", "abandoned"]).notNull().default("not_started"),
  currentStepOrder: int("currentStepOrder").notNull().default(0),
  blockReason: text("blockReason"),
  completedAt: timestamp("completedAt"),
  notes: text("notes"),
  evidenceJson: json("evidenceJson"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMCaseRow = typeof ckmCases.$inferSelect;

// ─── CKM Complaints ───────────────────────────────────────────────────────────
export const ckmComplaints = mysqlTable("ckm_complaints", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  organisationId: int("organisationId"),
  workflowId: int("workflowId"),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  subject: varchar("subject", { length: 512 }).notNull(),
  description: text("description").notNull(),
  status: mysqlEnum("status", ["draft", "submitted", "under_review", "resolved", "dismissed"]).notNull().default("draft"),
  referenceNumber: varchar("referenceNumber", { length: 64 }),
  resolutionNotes: text("resolutionNotes"),
  resolvedAt: timestamp("resolvedAt"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMComplaintRow = typeof ckmComplaints.$inferSelect;

// ─── CKM Appeals ─────────────────────────────────────────────────────────────
export const ckmAppeals = mysqlTable("ckm_appeals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  complaintId: int("complaintId"),
  caseId: int("caseId"),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  groundsForAppeal: text("groundsForAppeal").notNull(),
  status: mysqlEnum("status", ["draft", "filed", "under_review", "upheld", "dismissed"]).notNull().default("draft"),
  filedAt: timestamp("filedAt"),
  decidedAt: timestamp("decidedAt"),
  decisionNotes: text("decisionNotes"),
  schemaVersion: int("schemaVersion").notNull().default(1),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CKMAppealRow = typeof ckmAppeals.$inferSelect;

// ─── CKM Analytics Records (privacy-safe, no PII) ────────────────────────────
export const ckmAnalyticsRecords = mysqlTable("ckm_analytics_records", {
  id: int("id").autoincrement().primaryKey(),
  eventType: mysqlEnum("eventType", [
    "workflow_started", "step_blocked", "search_failed", "emergency_triggered",
    "workflow_completed", "article_read", "opportunity_viewed", "organisation_viewed",
  ]).notNull(),
  entityType: varchar("entityType", { length: 64 }),
  entityId: int("entityId"),
  entitySlug: varchar("entitySlug", { length: 128 }),
  jurisdictionCode: varchar("jurisdictionCode", { length: 16 }).notNull().default("KE"),
  anonymisedRegion: varchar("anonymisedRegion", { length: 128 }),
  sessionId: varchar("sessionId", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type CKMAnalyticsRecordRow = typeof ckmAnalyticsRecords.$inferSelect;

// ─── CKM Verification Records ─────────────────────────────────────────────────
export const ckmVerificationRecords = mysqlTable("ckm_verification_records", {
  id: int("id").autoincrement().primaryKey(),
  entityType: varchar("entityType", { length: 64 }).notNull(),
  entityId: int("entityId").notNull(),
  entitySlug: varchar("entitySlug", { length: 128 }),
  status: mysqlEnum("status", ["pending", "in_review", "verified", "rejected"]).notNull().default("pending"),
  verifiedBy: varchar("verifiedBy", { length: 255 }),
  notes: text("notes"),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
});
export type CKMVerificationRecordRow = typeof ckmVerificationRecords.$inferSelect;

// ─── CKM Notifications ────────────────────────────────────────────────────────
export const ckmNotifications = mysqlTable("ckm_notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  notificationType: mysqlEnum("notificationType", ["reminder", "alert", "opportunity_match", "system_update", "blocked_case"]).notNull().default("alert"),
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body").notNull(),
  deliveryChannel: mysqlEnum("deliveryChannel", ["in_app", "sms", "whatsapp", "email"]).notNull().default("in_app"),
  isRead: boolean("isRead").notNull().default(false),
  entityType: varchar("entityType", { length: 64 }),
  entityId: int("entityId"),
  actionUrl: varchar("actionUrl", { length: 512 }),
  scheduledAt: timestamp("scheduledAt"),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type CKMNotificationRow = typeof ckmNotifications.$inferSelect;

// ─── Founder Roadmap — Phase 1 ────────────────────────────────────────────────
// Private-by-default workspace for a founder building a project on Haki Navigator.
// Every entity is scoped to a workspace owner; collaborators require explicit invite.

export const founderWorkspaces = mysqlTable("founder_workspaces", {
  id: int("id").autoincrement().primaryKey(),
  ownerId: int("ownerId").notNull(), // FK → users.id
  slug: varchar("slug", { length: 128 }).notNull().unique(), // e.g. "building-haki-navigator"
  title: varchar("title", { length: 255 }).notNull(),
  subtitle: varchar("subtitle", { length: 512 }),
  templateId: varchar("templateId", { length: 64 }).default("haki-navigator-v1").notNull(),
  isArchived: boolean("isArchived").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type FounderWorkspace = typeof founderWorkspaces.$inferSelect;
export type InsertFounderWorkspace = typeof founderWorkspaces.$inferInsert;

export const workspaceMembers = mysqlTable("workspace_members", {
  id: int("id").autoincrement().primaryKey(),
  workspaceId: int("workspaceId").notNull(), // FK → founder_workspaces.id
  userId: int("userId").notNull(),           // FK → users.id
  role: mysqlEnum("role", ["owner", "collaborator", "advisor", "reviewer"]).notNull().default("collaborator"),
  invitedBy: int("invitedBy"),               // FK → users.id
  acceptedAt: timestamp("acceptedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;

// Roadmap stages are defined per workspace (cloned from template on workspace creation).
export const roadmapStages = mysqlTable("roadmap_stages", {
  id: int("id").autoincrement().primaryKey(),
  workspaceId: int("workspaceId").notNull(), // FK → founder_workspaces.id
  stageNumber: int("stageNumber").notNull(), // 1–8
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  objective: text("objective"),
  estimatedTimelineLabel: varchar("estimatedTimelineLabel", { length: 128 }).default("Planning estimate: to verify"),
  costStatusLabel: varchar("costStatusLabel", { length: 128 }).default("KSh — to verify"),
  status: mysqlEnum("status", ["not_started", "in_progress", "awaiting_evidence", "review_needed", "completed"]).notNull().default("not_started"),
  unlockedAt: timestamp("unlockedAt"), // null = locked; set when preceding stage gate passes
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type RoadmapStage = typeof roadmapStages.$inferSelect;
export type InsertRoadmapStage = typeof roadmapStages.$inferInsert;

export const roadmapTasks = mysqlTable("roadmap_tasks", {
  id: int("id").autoincrement().primaryKey(),
  stageId: int("stageId").notNull(), // FK → roadmap_stages.id
  workspaceId: int("workspaceId").notNull(),
  taskOrder: int("taskOrder").notNull().default(0),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  evidencePrompt: text("evidencePrompt"), // what evidence is expected
  isRequired: boolean("isRequired").default(true).notNull(),
  status: mysqlEnum("status", ["not_started", "in_progress", "awaiting_evidence", "completed", "skipped"]).notNull().default("not_started"),
  completedAt: timestamp("completedAt"),
  completedBy: int("completedBy"), // FK → users.id
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type RoadmapTask = typeof roadmapTasks.$inferSelect;
export type InsertRoadmapTask = typeof roadmapTasks.$inferInsert;

export const taskEvidence = mysqlTable("task_evidence", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("taskId").notNull(),       // FK → roadmap_tasks.id
  workspaceId: int("workspaceId").notNull(),
  uploadedBy: int("uploadedBy").notNull(), // FK → users.id
  evidenceType: mysqlEnum("evidenceType", ["document", "note", "link", "decision_log", "external_ref"]).notNull().default("note"),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"), // text note or URL
  storageKey: varchar("storageKey", { length: 512 }), // managed object storage key for files
  mimeType: varchar("mimeType", { length: 128 }),
  isConfidential: boolean("isConfidential").default(true).notNull(),
  isSuperseded: boolean("isSuperseded").default(false).notNull(),
  supersededBy: int("supersededBy"), // FK → task_evidence.id
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type TaskEvidence = typeof taskEvidence.$inferSelect;
export type InsertTaskEvidence = typeof taskEvidence.$inferInsert;

// Stage gates define what must be true before the next stage unlocks.
export const stageGates = mysqlTable("stage_gates", {
  id: int("id").autoincrement().primaryKey(),
  workspaceId: int("workspaceId").notNull(),
  fromStageNumber: int("fromStageNumber").notNull(),
  toStageNumber: int("toStageNumber").notNull(),
  gateType: mysqlEnum("gateType", ["all_required_tasks", "evidence_attached", "manual_review", "self_confirm"]).notNull().default("all_required_tasks"),
  isSatisfied: boolean("isSatisfied").default(false).notNull(),
  satisfiedAt: timestamp("satisfiedAt"),
  satisfiedBy: int("satisfiedBy"), // FK → users.id
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type StageGate = typeof stageGates.$inferSelect;

export const workspaceAuditEvents = mysqlTable("workspace_audit_events", {
  id: int("id").autoincrement().primaryKey(),
  workspaceId: int("workspaceId").notNull(),
  actorId: int("actorId").notNull(), // FK → users.id
  eventType: varchar("eventType", { length: 64 }).notNull(), // e.g. "task_completed", "stage_unlocked", "evidence_added"
  entityType: varchar("entityType", { length: 64 }), // "task", "stage", "evidence", "gate"
  entityId: int("entityId"),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type WorkspaceAuditEvent = typeof workspaceAuditEvents.$inferSelect;

// ─── Trusted Notice Board ──────────────────────────────────────────────────────
export const noticeSources = mysqlTable("notice_sources", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  shortName: varchar("shortName", { length: 64 }),
  authorityType: mysqlEnum("authorityType", ["government", "regulatory", "judicial", "county", "other"]).notNull().default("government"),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  logoUrl: varchar("logoUrl", { length: 512 }),
  isVerified: boolean("isVerified").notNull().default(false),
  verifiedAt: timestamp("verifiedAt"),
  verifiedBy: int("verifiedBy"), // FK users.id
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const notices = mysqlTable("notices", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: int("sourceId").notNull(), // FK notice_sources.id
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  category: mysqlEnum("category", ["levy", "regulation", "gazette", "tender", "policy", "court_order", "county", "other"]).notNull().default("other"),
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
  verificationStatus: mysqlEnum("verificationStatus", ["unverified", "editor_reviewed", "source_confirmed", "superseded", "retracted"]).notNull().default("unverified"),
  reviewedBy: int("reviewedBy"), // FK users.id
  reviewedAt: timestamp("reviewedAt"),
  supersededById: int("supersededById"), // FK notices.id (self-ref)
  isPublished: boolean("isPublished").notNull().default(false),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const noticeVersions = mysqlTable("notice_versions", {
  id: int("id").autoincrement().primaryKey(),
  noticeId: int("noticeId").notNull(), // FK notices.id
  versionNumber: int("versionNumber").notNull().default(1),
  changeDescription: text("changeDescription"),
  snapshotJson: json("snapshotJson"),
  createdBy: int("createdBy"), // FK users.id
  createdAt: timestamp("createdAt").defaultNow(),
});

export const noticeTags = mysqlTable("notice_tags", {
  id: int("id").autoincrement().primaryKey(),
  noticeId: int("noticeId").notNull(),
  tag: varchar("tag", { length: 128 }).notNull(),
});

export const noticeReads = mysqlTable("notice_reads", {
  id: int("id").autoincrement().primaryKey(),
  noticeId: int("noticeId").notNull(),
  userId: int("userId").notNull(),
  readAt: timestamp("readAt").defaultNow(),
});

export const noticeSaves = mysqlTable("notice_saves", {
  id: int("id").autoincrement().primaryKey(),
  noticeId: int("noticeId").notNull(),
  userId: int("userId").notNull(),
  savedAt: timestamp("savedAt").defaultNow(),
});

export const noticeReviewEvents = mysqlTable("notice_review_events", {
  id: int("id").autoincrement().primaryKey(),
  noticeId: int("noticeId").notNull(),
  reviewerId: int("reviewerId").notNull(),
  action: mysqlEnum("action", ["submitted", "approved", "rejected", "correction_requested", "superseded", "retracted"]).notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type NoticeSource = typeof noticeSources.$inferSelect;
export type Notice = typeof notices.$inferSelect;
export type NoticeRead = typeof noticeReads.$inferSelect;
export type NoticeSave = typeof noticeSaves.$inferSelect;

// ─── Community Pulse & Participation ──────────────────────────────────────────
export const consultations = mysqlTable("consultations", {
  id: int("id").autoincrement().primaryKey(),
  creatorId: int("creatorId").notNull(),
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  description: text("description"),
  mode: mysqlEnum("mode", ["community_pulse", "official_consultation"]).notNull().default("community_pulse"),
  status: mysqlEnum("status", ["draft", "open", "closed", "archived"]).notNull().default("draft"),
  collectionWindowStart: timestamp("collectionWindowStart"),
  collectionWindowEnd: timestamp("collectionWindowEnd"),
  minimumAggregationThreshold: int("minimumAggregationThreshold").notNull().default(10),
  isAnonymousAllowed: boolean("isAnonymousAllowed").notNull().default(true),
  privacyNoticeText: text("privacyNoticeText"),
  methodologyNotes: text("methodologyNotes"),
  verifiedIssuerId: int("verifiedIssuerId"),
  verifiedIssuerName: varchar("verifiedIssuerName", { length: 255 }),
  mandateSource: varchar("mandateSource", { length: 512 }),
  officialMandateUrl: varchar("officialMandateUrl", { length: 512 }),
  officialDeadlineTimezone: varchar("officialDeadlineTimezone", { length: 64 }),
  accessibilityPlan: text("accessibilityPlan"),
  offlineEntryAllowed: boolean("offlineEntryAllowed").notNull().default(false),
  governanceApprovalRef: varchar("governanceApprovalRef", { length: 255 }),
  dataGovernanceApprovedAt: timestamp("dataGovernanceApprovedAt"),
  dataGovernanceApprovedBy: int("dataGovernanceApprovedBy"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const consultationAuditEvents = mysqlTable("consultation_audit_events", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull(),
  actorId: int("actorId").notNull(),
  eventType: varchar("eventType", { length: 128 }).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const offlineResponseRecords = mysqlTable("offline_response_records", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull(),
  enteredByUserId: int("enteredByUserId").notNull(),
  respondentReference: varchar("respondentReference", { length: 128 }),
  provenanceNote: text("provenanceNote"),
  submittedAt: timestamp("submittedAt").defaultNow(),
});

export const consultationQuestions = mysqlTable("consultation_questions", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull(),
  questionNumber: int("questionNumber").notNull(),
  questionText: text("questionText").notNull(),
  questionType: mysqlEnum("questionType", ["text", "single_choice", "multiple_choice", "rating_1_5", "yes_no"]).notNull().default("text"),
  optionsJson: json("optionsJson"),
  isRequired: boolean("isRequired").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const participationResponses = mysqlTable("participation_responses", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull(),
  respondentId: int("respondentId"),
  sessionToken: varchar("sessionToken", { length: 128 }),
  isAnonymous: boolean("isAnonymous").notNull().default(false),
  submittedAt: timestamp("submittedAt").defaultNow(),
  ipHash: varchar("ipHash", { length: 64 }),
  consentGiven: boolean("consentGiven").notNull().default(false),
});

export const responseAnswers = mysqlTable("response_answers", {
  id: int("id").autoincrement().primaryKey(),
  responseId: int("responseId").notNull(),
  questionId: int("questionId").notNull(),
  answerText: text("answerText"),
  answerChoicesJson: json("answerChoicesJson"),
});

export const responseReceipts = mysqlTable("response_receipts", {
  id: int("id").autoincrement().primaryKey(),
  responseId: int("responseId").notNull().unique(),
  receiptCode: varchar("receiptCode", { length: 64 }).notNull().unique(),
  issuedAt: timestamp("issuedAt").defaultNow(),
});

export const moderationReports = mysqlTable("moderation_reports", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull(),
  reportedBy: int("reportedBy"),
  reportType: mysqlEnum("reportType", ["spam", "abusive", "misinformation", "other"]).notNull().default("other"),
  description: text("description"),
  status: mysqlEnum("status", ["open", "reviewed", "dismissed", "actioned"]).notNull().default("open"),
  reviewedBy: int("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const aggregatePublications = mysqlTable("aggregate_publications", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull(),
  publishedAt: timestamp("publishedAt").defaultNow(),
  aggregateJson: json("aggregateJson").notNull(),
  responseCount: int("responseCount").notNull(),
  methodologyNotes: text("methodologyNotes"),
  publishedBy: int("publishedBy"),
});

export type Consultation = typeof consultations.$inferSelect;
export type ConsultationQuestion = typeof consultationQuestions.$inferSelect;
export type ParticipationResponse = typeof participationResponses.$inferSelect;

// ─── Service Partner Directory ───────────────────────────────────────────────
export const servicePartners = mysqlTable("service_partners", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  partnerType: mysqlEnum("partnerType", ["legal_aid", "medical", "counseling", "government_agency", "ngo", "other"]).notNull().default("other"),
  description: text("description"),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  logoUrl: varchar("logoUrl", { length: 512 }),
  isVerified: boolean("isVerified").notNull().default(false),
  verificationDate: timestamp("verificationDate"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const partnerLocations = mysqlTable("partner_locations", {
  id: int("id").autoincrement().primaryKey(),
  partnerId: int("partnerId").notNull(),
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

export const partnerServices = mysqlTable("partner_services", {
  id: int("id").autoincrement().primaryKey(),
  partnerId: int("partnerId").notNull(),
  serviceName: varchar("serviceName", { length: 255 }).notNull(),
  serviceDescription: text("serviceDescription"),
  costType: mysqlEnum("costType", ["free", "sliding_scale", "fixed_fee", "variable"]).notNull().default("free"),
  costAmount: decimal("costAmount", { precision: 15, scale: 2 }),
  costNotes: text("costNotes"),
  timelineEstimate: varchar("timelineEstimate", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const partnerReviews = mysqlTable("partner_reviews", {
  id: int("id").autoincrement().primaryKey(),
  partnerId: int("partnerId").notNull(),
  userId: int("userId").notNull(),
  rating: int("rating").notNull(),
  comment: text("comment"),
  isVerifiedStay: boolean("isVerifiedStay").notNull().default(false),
  status: mysqlEnum("status", ["pending", "published", "flagged", "removed"]).notNull().default("pending"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type ServicePartner = typeof servicePartners.$inferSelect;
export type PartnerLocation = typeof partnerLocations.$inferSelect;
export type PartnerService = typeof partnerServices.$inferSelect;
export type PartnerReview = typeof partnerReviews.$inferSelect;

// ─── Resource Hub & Document Library ─────────────────────────────────────────
export const resourceCategories = mysqlTable("resource_categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  description: text("description"),
  iconName: varchar("iconName", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const resources = mysqlTable("resources", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  title: varchar("title", { length: 512 }).notNull(),
  slug: varchar("slug", { length: 512 }).notNull().unique(),
  description: text("description"),
  resourceType: mysqlEnum("resourceType", ["guide", "template", "form", "checklist", "law_summary"]).notNull().default("guide"),
  content: text("content"),
  fileUrl: varchar("fileUrl", { length: 512 }),
  fileSize: int("fileSize"),
  fileFormat: varchar("fileFormat", { length: 10 }),
  isFeatured: boolean("isFeatured").notNull().default(false),
  viewCount: int("viewCount").notNull().default(0),
  downloadCount: int("downloadCount").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const resourceTags = mysqlTable("resource_tags", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
});

export const resourcesToTags = mysqlTable("resources_to_tags", {
  resourceId: int("resourceId").notNull(),
  tagId: int("tagId").notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.resourceId, t.tagId] }),
}));

export type ResourceCategory = typeof resourceCategories.$inferSelect;
export type Resource = typeof resources.$inferSelect;
export type ResourceTag = typeof resourceTags.$inferSelect;

// ─── Feedback & Support System ───────────────────────────────────────────────
export const supportTickets = mysqlTable("support_tickets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  category: mysqlEnum("category", ["technical", "legal_content", "roadmap_help", "partnership", "other"]).notNull().default("other"),
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).notNull().default("medium"),
  status: mysqlEnum("status", ["open", "in_progress", "resolved", "closed"]).notNull().default("open"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const ticketMessages = mysqlTable("ticket_messages", {
  id: int("id").autoincrement().primaryKey(),
  ticketId: int("ticketId").notNull(),
  senderId: int("senderId").notNull(),
  message: text("message").notNull(),
  isAdminMessage: boolean("isAdminMessage").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const platformFeedback = mysqlTable("platform_feedback", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  rating: int("rating").notNull(),
  category: varchar("category", { length: 100 }),
  comment: text("comment"),
  isPublic: boolean("isPublic").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type SupportTicket = typeof supportTickets.$inferSelect;
export type TicketMessage = typeof ticketMessages.$inferSelect;
export type PlatformFeedback = typeof platformFeedback.$inferSelect;

// ─── Institutional Service Intelligence ──────────────────────────────────────
export const institutions = mysqlTable("institutions", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  institutionType: mysqlEnum("institutionType", ["ministry", "state_agency", "regulatory_body", "county_government", "judiciary", "other"]).notNull().default("other"),
  description: text("description"),
  websiteUrl: varchar("websiteUrl", { length: 512 }),
  logoUrl: varchar("logoUrl", { length: 512 }),
  adminUserId: int("adminUserId"),
  isVerified: boolean("isVerified").notNull().default(false),
  verifiedAt: timestamp("verifiedAt"),
  verifiedBy: int("verifiedBy"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const serviceCatalogue = mysqlTable("service_catalogue", {
  id: int("id").autoincrement().primaryKey(),
  institutionId: int("institutionId").notNull(),
  serviceName: varchar("serviceName", { length: 255 }).notNull(),
  serviceDescription: text("serviceDescription"),
  serviceCategory: varchar("serviceCategory", { length: 128 }),
  statedDeliveryTimeLabel: varchar("statedDeliveryTimeLabel", { length: 128 }),
  operatingHours: varchar("operatingHours", { length: 255 }),
  serviceChannel: mysqlEnum("serviceChannel", ["in_person", "online", "phone", "hybrid", "other"]).notNull().default("in_person"),
  officialSourceUrl: varchar("officialSourceUrl", { length: 512 }),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const serviceMetricDefinitions = mysqlTable("service_metric_definitions", {
  id: int("id").autoincrement().primaryKey(),
  institutionId: int("institutionId").notNull(),
  metricName: varchar("metricName", { length: 255 }).notNull(),
  metricDescription: text("metricDescription"),
  unit: varchar("unit", { length: 64 }),
  collectionMethod: mysqlEnum("collectionMethod", ["self_reported", "citizen_reported", "operational_data", "survey", "other"]).notNull().default("self_reported"),
  methodology: text("methodology"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const metricObservations = mysqlTable("metric_observations", {
  id: int("id").autoincrement().primaryKey(),
  metricDefinitionId: int("metricDefinitionId").notNull(),
  observedValue: decimal("observedValue", { precision: 12, scale: 4 }).notNull(),
  observationDate: date("observationDate").notNull(),
  collectionPeriodStart: date("collectionPeriodStart"),
  collectionPeriodEnd: date("collectionPeriodEnd"),
  sampleSize: int("sampleSize"),
  dataQualityState: mysqlEnum("dataQualityState", ["raw", "reviewed", "verified", "disputed"]).notNull().default("raw"),
  sourceNote: text("sourceNote"),
  recordedBy: int("recordedBy"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const institutionResponses = mysqlTable("institution_responses", {
  id: int("id").autoincrement().primaryKey(),
  institutionId: int("institutionId").notNull(),
  relatedEntityType: mysqlEnum("relatedEntityType", ["metric_observation", "moderation_report", "notice", "other"]).notNull().default("other"),
  relatedEntityId: int("relatedEntityId"),
  responseText: text("responseText").notNull(),
  respondedBy: int("respondedBy"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const correctionRequests = mysqlTable("correction_requests", {
  id: int("id").autoincrement().primaryKey(),
  institutionId: int("institutionId").notNull(),
  relatedEntityType: varchar("relatedEntityType", { length: 64 }),
  relatedEntityId: int("relatedEntityId"),
  requestDescription: text("requestDescription").notNull(),
  status: mysqlEnum("status", ["open", "under_review", "resolved", "dismissed"]).notNull().default("open"),
  requestedBy: int("requestedBy"),
  reviewedBy: int("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type Institution = typeof institutions.$inferSelect;
export type ServiceCatalogueItem = typeof serviceCatalogue.$inferSelect;
export type ServiceMetricDefinition = typeof serviceMetricDefinitions.$inferSelect;
export type MetricObservation = typeof metricObservations.$inferSelect;

// ─── Verified Business Directory ─────────────────────────────────────────────
export const businessProfiles = mysqlTable("business_profiles", {
  id: int("id").autoincrement().primaryKey(),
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
  claimedByUserId: int("claimedByUserId"),
  claimStatus: mysqlEnum("claimStatus", ["unclaimed", "pending", "claimed", "verified"]).notNull().default("unclaimed"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const businessClaims = mysqlTable("business_claims", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("businessProfileId").notNull(),
  userId: int("userId").notNull(),
  claimDescription: text("claimDescription"),
  evidenceUrl: varchar("evidenceUrl", { length: 512 }),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).notNull().default("pending"),
  reviewedBy: int("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const businessServiceOfferings = mysqlTable("business_service_offerings", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("businessProfileId").notNull(),
  offeringName: varchar("offeringName", { length: 255 }).notNull(),
  description: text("description"),
  priceRangeLabel: varchar("priceRangeLabel", { length: 128 }),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const businessFeedback = mysqlTable("business_feedback", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("businessProfileId").notNull(),
  submittedByUserId: int("submittedByUserId"),
  experienceType: mysqlEnum("experienceType", ["positive", "neutral", "negative", "question"]).notNull().default("neutral"),
  feedbackText: text("feedbackText").notNull(),
  isPrivateToBusinessOnly: boolean("isPrivateToBusinessOnly").notNull().default(true),
  isAnonymous: boolean("isAnonymous").notNull().default(false),
  moderationStatus: mysqlEnum("moderationStatus", ["pending", "approved", "rejected"]).notNull().default("pending"),
  submittedAt: timestamp("submittedAt").defaultNow(),
});

export const businessResponses = mysqlTable("business_responses", {
  id: int("id").autoincrement().primaryKey(),
  feedbackId: int("feedbackId").notNull(),
  respondedByUserId: int("respondedByUserId").notNull(),
  responseText: text("responseText").notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const businessModerationEvents = mysqlTable("business_moderation_events", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("businessProfileId"),
  feedbackId: int("feedbackId"),
  moderatorId: int("moderatorId").notNull(),
  action: mysqlEnum("action", ["approved", "rejected", "flagged", "removed"]).notNull(),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type BusinessClaim = typeof businessClaims.$inferSelect;
export type BusinessServiceOffering = typeof businessServiceOfferings.$inferSelect;
export type BusinessFeedback = typeof businessFeedback.$inferSelect;

// ─── Accessibility & Inclusion ───────────────────────────────────────────────
export const accessibilityReports = mysqlTable("accessibility_reports", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  targetType: mysqlEnum("targetType", ["physical_location", "digital_service", "journey_step", "other"]).notNull(),
  targetId: int("targetId").notNull(),
  accessibilityType: mysqlEnum("accessibilityType", ["mobility", "visual", "hearing", "cognitive", "other"]).notNull(),
  issueDescription: text("issueDescription").notNull(),
  suggestedImprovement: text("suggestedImprovement"),
  status: mysqlEnum("status", ["reported", "under_review", "action_taken", "dismissed"]).notNull().default("reported"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const inclusionProfiles = mysqlTable("inclusion_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  preferredLanguage: varchar("preferredLanguage", { length: 10 }).default("sw"),
  readingLevel: mysqlEnum("readingLevel", ["basic", "intermediate", "advanced"]).default("intermediate"),
  assistiveTechUsed: text("assistiveTechUsed"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export const inclusiveContentVariants = mysqlTable("inclusive_content_variants", {
  id: int("id").autoincrement().primaryKey(),
  originalContentType: varchar("originalContentType", { length: 64 }).notNull(),
  originalContentId: int("originalContentId").notNull(),
  variantType: mysqlEnum("variantType", ["simplified_text", "audio_transcript", "braille_ready", "sign_language_video"]).notNull(),
  variantContent: text("variantContent").notNull(),
  language: varchar("language", { length: 10 }).default("sw"),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type AccessibilityReport = typeof accessibilityReports.$inferSelect;
export type InclusionProfile = typeof inclusionProfiles.$inferSelect;
export type InclusiveContentVariant = typeof inclusiveContentVariants.$inferSelect;
