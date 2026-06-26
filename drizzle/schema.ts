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
