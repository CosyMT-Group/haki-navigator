import { z } from "zod";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  emergencyContacts,
  taxonomyCategories,
  ckmWorkflows,
  emergencyDimensionTypes,
  emergencyScenarios,
  incidents,
  incidentSubjects,
  incidentDimensions,
  responseActions,
  escalations,
  handovers,
  publicAlerts,
  communications,
  missingPersonCases,
  foundPersonCases,
  missingPersonCandidateMatches,
  reunifications,
  organizationMemberships,
  organizationOperationalStatus,
  businessProfiles,
  businessLocations,
  organizations,
  organizationJurisdictionalPresences,
  jurisdictions,
  capabilities,
  organizationCapabilities,
  institutionalReports,
  externalReferences,
  users,
  pathways,
  pathwayStages,
  pathwayBindings,
  pathwayInstances,
  stageInstances,
  questions,
  questionAnswers,
  protocols,
  checklists,
  checklistItems,
  checklistExecutions,
} from "../../drizzle/schema";
import { eq, and, or, like, asc, desc, inArray, gt, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { requireOrgAccess } from "../_core/orgAccess";
import { publishBroadcastCivicNotification } from "../_core/civicNotifications";
import { getInstitutionalReportingAdapter } from "../institutionalReporting/adapterFactory";
import { routeToSimulatedStation } from "../institutionalReporting/simulatedPoliceAdapter";
import { getPoliceReportGuidance } from "../institutionalReporting/eligibility";
import type { StructuredReportPackage, InstitutionType } from "../institutionalReporting/types";
import { activatePathwaysForDimension } from "../pathwayEngine/activation";
import { ESCALATION_TRIGGER_RULES } from "../pathwayEngine/escalationRules";
import type { OpsStatisticalReliability } from "../../shared/ops";

// Response lifecycle states response_actions can never leave once reached
// (migration 0037's own status vocabulary) -- a terminal state stays
// terminal.
const TERMINAL_RESPONSE_STATUSES = ["completed", "cancelled", "declined"] as const;

// Migration 0041: who may add subjects/dimensions or change dimension
// status on an incident -- the incident's own reporter, an admin, or any
// active member of an organization currently holding a response_actions
// row on one of the incident's dimensions (a responder can expand
// classification based on what they find on scene). The third path
// reuses requireOrgAccess (server/_core/orgAccess.ts) rather than
// reimplementing its role-rank comparison, trying each distinct
// responding organization at the lowest bar ("viewer") until one
// succeeds. Real and tested, but currently unreachable in production for
// the same already-documented reason as assignResponse/claimForOrganization:
// organization_memberships has 0 rows.
//
// Migration 0049: a represented guardian of any subject in the incident
// gets the same standing -- "guardian relationship can be represented"
// and "safeguarding rules are enforceable," not merely stored data.
async function assertCanManageIncident(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  userId: number,
  role: string,
  incidentId: number,
) {
  const [incident] = await db.select().from(incidents).where(eq(incidents.id, incidentId)).limit(1);
  if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: "Incident not found." });
  if (incident.reportedByUserId === userId || role === "admin") return incident;

  const [guardianedSubject] = await db
    .select({ id: incidentSubjects.id })
    .from(incidentSubjects)
    .where(and(eq(incidentSubjects.incidentId, incidentId), eq(incidentSubjects.guardianUserId, userId)))
    .limit(1);
  if (guardianedSubject) return incident;

  const responderOrgs = await db
    .selectDistinct({ organizationId: responseActions.organizationId })
    .from(responseActions)
    .innerJoin(incidentDimensions, eq(incidentDimensions.id, responseActions.dimensionId))
    .innerJoin(incidentSubjects, eq(incidentSubjects.id, incidentDimensions.subjectId))
    .where(eq(incidentSubjects.incidentId, incidentId));

  for (const { organizationId } of responderOrgs) {
    try {
      await requireOrgAccess(db, userId, organizationId, "viewer");
      return incident;
    } catch {
      // not a member of this responding org -- try the next one
    }
  }
  throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this incident." });
}

// Real haversine distance in kilometers -- pure math, not a simulated
// number. Only ever called when both points are real coordinates that
// actually exist in the data (migration 0050's own comment explains why
// that's almost never true yet).
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const CAPACITY_RANK: Record<string, number> = { available: 0, limited: 1, unknown: 2, full: 3 };

async function resolveIncidentIdForSubject(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  incidentSubjectId: number,
) {
  const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, incidentSubjectId)).limit(1);
  if (!subject) throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found." });
  return subject.incidentId;
}

async function resolveIncidentIdForDimension(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  dimensionId: number,
) {
  const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, dimensionId)).limit(1);
  if (!dimension) throw new TRPCError({ code: "NOT_FOUND", message: "Incident dimension not found." });
  const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, dimension.subjectId)).limit(1);
  if (!subject) throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found." });
  return subject.incidentId;
}

// Institutional Reporting authorization (Section 21 of the directive):
// dimension-scoped, not incident-scoped -- assertCanManageIncident alone is
// too broad here. A responder org actively assigned to this incident's
// MEDICAL dimension must not automatically see a police report attached to
// a different (crime) dimension of the same incident just because both
// dimensions share an incident. Owner/admin/guardian retain full standing
// (same as assertCanManageIncident); a responder org's standing is
// re-checked against this SPECIFIC dimension's own response_actions rows,
// not the incident's response_actions as a whole.
async function assertCanAccessDimension(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  userId: number,
  role: string,
  dimensionId: number,
) {
  const incidentId = await resolveIncidentIdForDimension(db, dimensionId);
  const [incident] = await db.select().from(incidents).where(eq(incidents.id, incidentId)).limit(1);
  if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: "Incident not found." });
  if (incident.reportedByUserId === userId || role === "admin") return incident;

  const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, dimensionId)).limit(1);
  if (!dimension) throw new TRPCError({ code: "NOT_FOUND", message: "Incident dimension not found." });
  const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, dimension.subjectId)).limit(1);
  if (subject?.guardianUserId === userId) return incident;

  const responderOrgs = await db
    .selectDistinct({ organizationId: responseActions.organizationId })
    .from(responseActions)
    .where(eq(responseActions.dimensionId, dimensionId));

  for (const { organizationId } of responderOrgs) {
    try {
      await requireOrgAccess(db, userId, organizationId, "viewer");
      return incident;
    } catch {
      // not a member of this dimension's responding org -- try the next one
    }
  }
  throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this dimension's institutional reports." });
}

// ── Display Helper Maps for Backward Compatibility ────────────────────────────

const LEGACY_ID_MAP: Record<string, string> = {
  "emergency-accident": "accident",
  "emergency-medical": "medical",
  "emergency-road-breakdown": "road_breakdown",
  "emergency-fire": "fire",
  "emergency-flood": "flood",
  "emergency-natural-disaster": "natural_disaster",
  "emergency-building-collapse": "building_collapse",
  "emergency-gas-leak": "gas_leak",
  "emergency-drowning": "drowning",
  "emergency-crime": "crime",
  "emergency-domestic-violence": "domestic_violence",
  "emergency-animal-attack": "animal_attack",
  "emergency-missing-child": "missing_child",
  "emergency-missing-person": "missing_person",
  "emergency-mental-health": "mental_health",
  "emergency-utility": "utility",
  "emergency-water": "water",
  "emergency-poisoning": "poisoning",
  "emergency-civil-unrest": "civil_unrest",
  "emergency-other": "other",
  "emergency-child-protection": "child_protection",
  // Missing entry, found during the redesign audit: without it, the
  // fallback `row.slug.replace(/^emergency-/, "")` produced the HYPHENATED
  // "legal-aid" -- which can never match this file's or Emergency.tsx's
  // underscore-style lookup keys (CATEGORY_GUIDANCE, CATEGORY_TO_SCENARIO_KEY,
  // CATEGORY_CONTACT_HINTS), even if entries existed for it. Every other
  // multi-word category here has an explicit entry for exactly this reason.
  "emergency-legal-aid": "legal_aid",
};

const DISPLAY_GROUP_MAP: Record<string, string> = {
  "accident": "Medical & Road",
  "medical": "Medical & Road",
  "road_breakdown": "Medical & Road",
  "poisoning": "Medical & Road",
  "fire": "Fire & Disaster",
  "flood": "Fire & Disaster",
  "natural_disaster": "Fire & Disaster",
  "building_collapse": "Fire & Disaster",
  "gas_leak": "Fire & Disaster",
  "drowning": "Fire & Disaster",
  "crime": "Violence & Crime",
  "domestic_violence": "Violence & Crime",
  "animal_attack": "Violence & Crime",
  "civil_unrest": "Violence & Crime",
  "missing_child": "Child & Family",
  "missing_person": "Child & Family",
  "child_protection": "Child & Family",
  "mental_health": "Mental Health",
  "utility": "Utilities",
  "water": "Utilities",
  "other": "Other",
  "contacts": "Other",
  "first-aid": "Other",
};

const COLOR_CLASS_MAP: Record<string, string> = {
  red: "bg-red-100 text-red-700 border-red-200",
  rose: "bg-rose-100 text-rose-700 border-rose-200",
  orange: "bg-orange-100 text-orange-700 border-orange-200",
  blue: "bg-blue-100 text-blue-700 border-blue-200",
  purple: "bg-purple-100 text-purple-700 border-purple-200",
  pink: "bg-pink-100 text-pink-700 border-pink-200",
  teal: "bg-teal-100 text-teal-700 border-teal-200",
  cyan: "bg-cyan-100 text-cyan-700 border-cyan-200",
  violet: "bg-violet-100 text-violet-700 border-violet-200",
  amber: "bg-amber-100 text-amber-700 border-amber-200",
  sky: "bg-sky-100 text-sky-700 border-sky-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
};

function formatCategory(row: any) {
  const legacyId = LEGACY_ID_MAP[row.slug] || row.slug.replace(/^emergency-/, "");
  const group = DISPLAY_GROUP_MAP[legacyId] || "Other";
  const colorClass = COLOR_CLASS_MAP[row.colorToken] || "bg-muted text-muted-foreground border-border";

  return {
    // Canonical Taxonomy Properties
    id: legacyId, // Legacy compatibility ID
    slug: row.slug, // Canonical taxonomy slug
    parentSlug: row.parentSlug,
    label: row.label,
    description: row.description,
    icon: row.icon,
    colorToken: row.colorToken,
    color: colorClass, // Tailwind CSS classes for UI rendering
    group: group, // Category grouping for UI layout
    sortOrder: row.sortOrder,
    isPinned: row.isPinned,
    isActive: row.isActive,
    exampleQuery: row.exampleQuery,
    journeyDomain: row.journeyDomain,
    jurisdiction: row.jurisdiction,
    // Synonyms for search and UDRE resolution
    synonyms: [
      legacyId,
      row.slug,
      row.label.toLowerCase(),
      ...(legacyId === "domestic_violence" ? ["gbv", "gender_based_violence"] : []),
      ...(legacyId === "missing_child" ? ["lost_child"] : []),
      ...(legacyId === "accident" ? ["road_accident"] : []),
    ],
  };
}

export const emergencyRouter = router({
  /**
   * List all taxonomy-managed Emergency Categories.
   * Driven from taxonomyCategories table where parentSlug = 'emergencies'.
   */
  listCategories: publicProcedure
    .input(z.object({ jurisdiction: z.string().default("KE") }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const rows = await db
        .select()
        .from(taxonomyCategories)
        .where(
          and(
            eq(taxonomyCategories.parentSlug, "emergencies"),
            eq(taxonomyCategories.isActive, true),
            eq(taxonomyCategories.jurisdiction, input?.jurisdiction ?? "KE")
          )
        )
        .orderBy(asc(taxonomyCategories.sortOrder), asc(taxonomyCategories.label));

      return rows.map(formatCategory);
    }),

  /**
   * Get a single emergency category by slug or legacy ID.
   */
  getCategoryBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;

      const canonicalSlug = input.slug.startsWith("emergency-")
        ? input.slug
        : `emergency-${input.slug.replace(/_/g, "-")}`;

      const [row] = await db
        .select()
        .from(taxonomyCategories)
        .where(
          and(
            eq(taxonomyCategories.isActive, true),
            or(
              eq(taxonomyCategories.slug, input.slug),
              eq(taxonomyCategories.slug, canonicalSlug)
            )
          )
        )
        .limit(1);

      return row ? formatCategory(row) : null;
    }),

  /**
   * List active Emergency Contacts / Hotlines.
   * Can be filtered by category (supports canonical slug, legacy category name, or all).
   */
  listContacts: publicProcedure
    .input(z.object({ category: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const rows = await db
        .select()
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true))
        .orderBy(desc(isNull(emergencyContacts.county)), asc(emergencyContacts.id));

      if (input?.category && input.category !== "all") {
        const catKey = input.category.toLowerCase().replace(/^emergency-/, "").replace(/-/g, "_");
        return rows.filter((c) => {
          if (!c.category) return true;
          const contactCat = c.category.toLowerCase();
          return (
            contactCat === catKey ||
            contactCat.includes(catKey) ||
            catKey.includes(contactCat)
          );
        });
      }

      return rows;
    }),

  /**
   * Get guidance and workflows for an emergency category.
   */
  getGuidance: publicProcedure
    .input(z.object({ categorySlug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { workflows: [], contacts: [] };

      const categoryKey = input.categorySlug.replace(/^emergency-/, "").replace(/-/g, "_");

      const workflows = await db
        .select()
        .from(ckmWorkflows)
        .where(eq(ckmWorkflows.isActive, true));

      const filteredWorkflows = workflows.filter((w) => {
        const wfSlug = w.slug.toLowerCase();
        const wfTag = (w.domainTag || "").toLowerCase();
        return wfSlug.includes(categoryKey) || wfTag.includes(categoryKey);
      });

      const contacts = await db
        .select()
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true));

      return {
        categoryKey,
        workflows: filteredWorkflows,
        contacts,
      };
    }),

  /**
   * Search across emergency categories and hotlines.
   */
  searchEmergencyData: publicProcedure
    .input(z.object({ query: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { categories: [], contacts: [] };

      const term = `%${input.query}%`;

      const categories = await db
        .select()
        .from(taxonomyCategories)
        .where(
          and(
            eq(taxonomyCategories.parentSlug, "emergencies"),
            eq(taxonomyCategories.isActive, true),
            or(
              like(taxonomyCategories.label, term),
              like(taxonomyCategories.description, term),
              like(taxonomyCategories.exampleQuery, term)
            )
          )
        )
        .limit(10);

      const contacts = await db
        .select()
        .from(emergencyContacts)
        .where(
          and(
            eq(emergencyContacts.isActive, true),
            or(
              like(emergencyContacts.name, term),
              like(emergencyContacts.description, term)
            )
          )
        )
        .limit(10);

      return {
        categories: categories.map(formatCategory),
        contacts,
      };
    }),

  // ── Emergency Architecture Phases 3–5 (migrations 0035–0037) ─────────────
  // The structured taxonomy/incident/response model, separate from the
  // legacy taxonomyCategories/emergencyContacts surface above -- neither
  // replaces the other in this pass.

  listDimensionTypes: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.isActive, true));
  }),

  listScenarios: publicProcedure
    .input(z.object({ dimensionTypeId: z.number().int().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [eq(emergencyScenarios.isActive, true)];
      if (input?.dimensionTypeId) conditions.push(eq(emergencyScenarios.dimensionTypeId, input.dimensionTypeId));
      return db.select().from(emergencyScenarios).where(and(...conditions));
    }),

  // Anonymous reporting stays possible -- matching the moderationReports /
  // accessibilityReports precedent already in this codebase. GBV and
  // child-safety scenarios need a non-forced-login path.
  // Also creates the incident's first subject and dimension (migration
  // 0041) -- seeded from the scenario's own dimensionTypeId, so the
  // simple, single-dimension case stays a one-call flow. Multi-subject/
  // multi-dimension incidents are built afterward via addSubject/
  // addDimension, not by making every report complex up front.
  reportIncident: publicProcedure
    .input(z.object({
      scenarioId: z.number().int(),
      subjectType: z.enum(["individual", "population", "infrastructure"]).default("individual"),
      description: z.string().optional(),
      locationDescription: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      // Structured operational location (migration 0085) -- all optional,
      // since a real report may carry any subset of these (GPS alone,
      // landmark alone, or both). Never inferred from one another here.
      county: z.string().max(100).optional(),
      subCounty: z.string().max(100).optional(),
      ward: z.string().max(100).optional(),
      estate: z.string().max(150).optional(),
      landmark: z.string().optional(),
      road: z.string().optional(),
      building: z.string().optional(),
      floorRoom: z.string().optional(),
      accessNotes: z.string().optional(),
      locationConfidence: z.enum(["exact", "approximate", "described"]).optional(),
      locationSource: z.enum(["gps", "manual", "responder_confirmed"]).optional(),
      isMinor: z.boolean().optional(),
      guardianUserId: z.number().int().optional(),
      // Offline-first submission queue support (migration 0090). Optional:
      // a caller that doesn't send one (most existing callers, and any
      // client not yet updated) gets the pre-existing behavior exactly --
      // no key stored, ordinary insert, no idempotency check.
      idempotencyKey: z.string().min(1).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.id, input.scenarioId)).limit(1);
      if (!scenario) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown emergency scenario." });

      // Idempotency: a retried submission with the SAME key returns the
      // incident/subject/dimension the original call already created,
      // instead of creating a duplicate incident. Backstopped by
      // incidents_idempotency_unique (migration 0090) at the database
      // layer, same pattern as submitInstitutionalReport (migration 0052).
      if (input.idempotencyKey) {
        const [existingIncident] = await db.select().from(incidents).where(eq(incidents.idempotencyKey, input.idempotencyKey)).limit(1);
        if (existingIncident) {
          const [existingSubject] = await db.select().from(incidentSubjects)
            .where(eq(incidentSubjects.incidentId, existingIncident.id)).orderBy(asc(incidentSubjects.createdAt)).limit(1);
          const [existingDimension] = existingSubject
            ? await db.select().from(incidentDimensions).where(eq(incidentDimensions.subjectId, existingSubject.id)).orderBy(asc(incidentDimensions.createdAt)).limit(1)
            : [undefined];
          if (existingSubject && existingDimension) {
            return { incident: existingIncident, subject: existingSubject, dimension: existingDimension };
          }
          // Incident row exists but its subject/dimension are missing --
          // a real, unrecovered partial-write anomaly, not something to
          // paper over with a guess. Fall through and let the unique
          // index reject a true duplicate-key retry rather than silently
          // returning an incomplete result.
        }
      }

      const hasStructuredLocation = Boolean(
        input.county || input.subCounty || input.ward || input.estate || input.landmark ||
        input.road || input.building || input.floorRoom || input.accessNotes ||
        input.locationConfidence || input.locationSource || input.latitude || input.longitude,
      );

      const [incident] = await db.insert(incidents).values({
        scenarioId: input.scenarioId,
        reportedByUserId: ctx.user?.id ?? null,
        description: input.description,
        locationDescription: input.locationDescription,
        latitude: input.latitude,
        longitude: input.longitude,
        county: input.county,
        subCounty: input.subCounty,
        ward: input.ward,
        estate: input.estate,
        landmark: input.landmark,
        road: input.road,
        building: input.building,
        floorRoom: input.floorRoom,
        accessNotes: input.accessNotes,
        locationConfidence: input.locationConfidence,
        locationSource: input.locationSource,
        locationCapturedAt: hasStructuredLocation ? new Date() : undefined,
        idempotencyKey: input.idempotencyKey,
      } as any).returning();

      const [subject] = await db.insert(incidentSubjects).values({
        incidentId: incident.id,
        subjectType: input.subjectType,
        isMinor: input.isMinor ?? false,
        guardianUserId: input.guardianUserId,
      } as any).returning();

      const [dimension] = await db.insert(incidentDimensions).values({
        subjectId: subject.id,
        dimensionTypeId: scenario.dimensionTypeId,
      } as any).returning();

      // Additive: composes whatever pathways are bound to this dimension
      // type. A misconfigured/missing binding must never block incident
      // creation itself, hence the isolated try/catch.
      try {
        await activatePathwaysForDimension(db, dimension.id);
      } catch (err) {
        console.warn("[activatePathwaysForDimension] reportIncident:", (err as Error).message);
      }

      return { incident, subject, dimension };
    }),

  addSubject: protectedProcedure
    .input(z.object({
      incidentId: z.number().int(),
      subjectType: z.enum(["individual", "population", "infrastructure"]),
      identificationStatus: z.enum(["unidentified", "partial", "identified"]).optional(),
      displayLabel: z.string().optional(),
      estimatedCount: z.number().int().optional(),
      isMinor: z.boolean().optional(),
      guardianUserId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, input.incidentId);

      const [subject] = await db.insert(incidentSubjects).values({
        incidentId: input.incidentId,
        subjectType: input.subjectType,
        identificationStatus: input.identificationStatus,
        displayLabel: input.displayLabel,
        estimatedCount: input.estimatedCount,
        isMinor: input.isMinor ?? false,
        guardianUserId: input.guardianUserId,
      } as any).returning();

      return subject;
    }),

  addDimension: protectedProcedure
    .input(z.object({
      subjectId: z.number().int(),
      dimensionTypeKey: z.string(),
      severity: z.enum(["critical", "high", "moderate", "low"]).optional(),
      privacyClassification: z.enum(["standard", "sensitive", "restricted"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, input.subjectId)).limit(1);
      if (!subject) throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found." });
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, subject.incidentId);

      const [dimensionType] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.key, input.dimensionTypeKey)).limit(1);
      if (!dimensionType) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown dimension type." });

      const [dimension] = await db.insert(incidentDimensions).values({
        subjectId: input.subjectId,
        dimensionTypeId: dimensionType.id,
        severity: input.severity,
        privacyClassification: input.privacyClassification,
      } as any).returning();

      try {
        await activatePathwaysForDimension(db, dimension.id);
      } catch (err) {
        console.warn("[activatePathwaysForDimension] addDimension:", (err as Error).message);
      }

      return dimension;
    }),

  updateSubject: protectedProcedure
    .input(z.object({
      subjectId: z.number().int(),
      identificationStatus: z.enum(["unidentified", "partial", "identified"]).optional(),
      displayLabel: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, input.subjectId)).limit(1);
      if (!subject) throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found." });
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, subject.incidentId);

      const [updated] = await db
        .update(incidentSubjects)
        .set({
          ...(input.identificationStatus ? { identificationStatus: input.identificationStatus } : {}),
          ...(input.displayLabel !== undefined ? { displayLabel: input.displayLabel } : {}),
          updatedAt: new Date(),
        })
        .where(eq(incidentSubjects.id, input.subjectId))
        .returning();

      return updated;
    }),

  // ── Incident-level status/lifecycle ──────────────────────────────────────
  // A real gap found by direct end-to-end testing: updateDimensionStatus
  // (just below) already let a dimension move open -> in_progress ->
  // resolved/closed, and escalations/institutionalReports/handovers/
  // communications each stamp their OWN acknowledgedAt -- but nothing
  // anywhere in this router ever set incidents.acknowledgedAt/resolvedAt/
  // closedAt themselves. getIncidentTimeline and the citizen-facing
  // "Acknowledged"/"Resolved" status polling (client/src/pages/Emergency.tsx
  // ReportToHakiPanel) both read these fields -- they existed and were
  // read, but nothing could ever write them, so a report could never
  // actually progress past "reported" in the UI. This is information/
  // process tracking only: marking that a human (an admin, or a
  // responder actually assigned to this incident) has acknowledged or
  // progressed the case -- it does not represent, and must never be
  // presented as, an automated dispatch or a clinical/hospital admission
  // decision.
  updateIncidentStatus: protectedProcedure
    .input(z.object({
      incidentId: z.number().int(),
      status: z.enum(["acknowledged", "in_progress", "resolved", "closed", "false_report"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      const incident = await assertCanManageIncident(db, ctx.user.id, ctx.user.role, input.incidentId);

      const now = new Date();
      const [updated] = await db
        .update(incidents)
        .set({
          status: input.status,
          updatedAt: now,
          // Never overwrite an earlier real timestamp with a later one --
          // acknowledgedAt records the FIRST acknowledgment, not the most
          // recent status change.
          ...(input.status === "acknowledged" && !incident.acknowledgedAt ? { acknowledgedAt: now } : {}),
          ...((input.status === "resolved" || input.status === "closed" || input.status === "false_report") && !incident.resolvedAt ? { resolvedAt: now } : {}),
          ...((input.status === "closed" || input.status === "false_report") ? { closedAt: now } : {}),
        })
        .where(eq(incidents.id, input.incidentId))
        .returning();

      return updated;
    }),

  updateDimensionStatus: protectedProcedure
    .input(z.object({
      dimensionId: z.number().int(),
      status: z.enum(["open", "in_progress", "resolved", "closed"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, input.dimensionId)).limit(1);
      if (!dimension) throw new TRPCError({ code: "NOT_FOUND", message: "Incident dimension not found." });
      const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, dimension.subjectId)).limit(1);
      if (!subject) throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found." });
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, subject.incidentId);

      const closing = input.status === "resolved" || input.status === "closed";
      const [updated] = await db
        .update(incidentDimensions)
        .set({
          status: input.status,
          updatedAt: new Date(),
          ...(closing ? { closedAt: new Date() } : {}),
        })
        .where(eq(incidentDimensions.id, input.dimensionId))
        .returning();

      return updated;
    }),

  // Migration 0042: Escalation. Scoped to a dimension, same authorization
  // as addDimension/updateDimensionStatus (incident owner, admin, or an
  // active responder on this incident).
  escalateDimension: protectedProcedure
    .input(z.object({
      dimensionId: z.number().int(),
      trigger: z.enum(["severity_increase", "responder_unavailable", "capability_insufficient", "response_timeout", "jurisdiction_change", "manual"]),
      reason: z.string().optional(),
      targetOrganizationId: z.number().int().optional(),
      targetDescription: z.string().optional(),
      requiresAuthorization: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency escalation is temporarily unavailable" });

      const incidentId = await resolveIncidentIdForDimension(db, input.dimensionId);
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, incidentId);

      const [escalation] = await db.insert(escalations).values({
        dimensionId: input.dimensionId,
        triggeredByUserId: ctx.user.id,
        trigger: input.trigger,
        reason: input.reason,
        targetOrganizationId: input.targetOrganizationId,
        targetDescription: input.targetDescription,
        requiresAuthorization: input.requiresAuthorization ?? false,
      } as any).returning();

      return escalation;
    }),

  // ── Escalation recommendation (Emergency Architecture, phase 4) ─────────
  // Reads this dimension's REAL answered critical questions and checks them
  // against ESCALATION_TRIGGER_RULES (server/pathwayEngine/escalationRules.ts).
  // Deliberately read-only and advisory: it never calls escalateDimension
  // itself, never notifies an organization, never creates an escalation
  // row. A human (citizen or responder) decides whether to act on the
  // recommendation via the existing escalateDimension mutation, unchanged.
  // This is the connection between the playbook layer and the escalation
  // layer the architecture asks for -- a real signal surfaced for a human
  // decision, never an autonomous action.
  getEscalationRecommendation: protectedProcedure
    .input(z.object({ dimensionId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { recommended: false, trigger: null, reasons: [] as string[] };
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, input.dimensionId);

      const answers = await db.select().from(questionAnswers).where(eq(questionAnswers.dimensionId, input.dimensionId));
      if (answers.length === 0) return { recommended: false, trigger: null, reasons: [] as string[] };

      const questionIds = Array.from(new Set<number>(answers.map((a): number => a.questionId)));
      const questionRows = await db.select().from(questions).where(inArray(questions.id, questionIds));
      const keyById = new Map<number, string>(questionRows.map((q) => [q.id, q.key]));

      // Most recent answer per question wins, matching answerQuestion's own
      // append-only history (a later answer supersedes an earlier one for
      // recommendation purposes, without deleting the audit trail). Sort
      // ascending then overwrite -- the last write for each key is the
      // latest one.
      const latestValueByKey = new Map<string, string>();
      const sortedAnswers = [...answers].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      for (const a of sortedAnswers) {
        const key = keyById.get(a.questionId);
        if (!key) continue;
        latestValueByKey.set(key, a.answerValue);
      }

      const matched = ESCALATION_TRIGGER_RULES.filter((rule) => latestValueByKey.get(rule.questionKey) === rule.matchValue);

      return {
        recommended: matched.length > 0,
        trigger: matched[0]?.trigger ?? null,
        reasons: matched.map((m) => m.reason),
      };
    }),

  // Who may acknowledge: a member of the target organization, or an
  // admin. An escalation with no canonical targetOrganizationId (only a
  // free-text targetDescription) can only be acknowledged by an admin --
  // there is no organization to check membership against.
  acknowledgeEscalation: protectedProcedure
    .input(z.object({ escalationId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency escalation is temporarily unavailable" });

      const [escalation] = await db.select().from(escalations).where(eq(escalations.id, input.escalationId)).limit(1);
      if (!escalation) throw new TRPCError({ code: "NOT_FOUND", message: "Escalation not found." });

      // Fixed bug: the comment above already documented "a member of the
      // target organization, OR an admin," but the code only ever checked
      // ctx.user.role for the no-target-org branch -- an admin with a real
      // targetOrganizationId still fell into requireOrgAccess and was
      // rejected, since organization_memberships has 0 rows in production.
      if (ctx.user.role !== "admin" && escalation.targetOrganizationId) {
        await requireOrgAccess(db, ctx.user.id, escalation.targetOrganizationId, "viewer");
      } else if (ctx.user.role !== "admin" && !escalation.targetOrganizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "This escalation has no canonical target organization -- only an admin can acknowledge it." });
      }

      const [updated] = await db
        .update(escalations)
        .set({ status: "acknowledged", acknowledgedAt: new Date(), updatedAt: new Date() })
        .where(eq(escalations.id, input.escalationId))
        .returning();

      return updated;
    }),

  // Deliberately admin-only: the checklist's explicit "cross-border
  // escalation requires human authorization" rule, kept strict rather
  // than delegated to any org member.
  authorizeEscalation: adminProcedure
    .input(z.object({ escalationId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency escalation is temporarily unavailable" });

      const [updated] = await db
        .update(escalations)
        .set({ authorizedByUserId: ctx.user.id, authorizedAt: new Date(), updatedAt: new Date() })
        .where(eq(escalations.id, input.escalationId))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Escalation not found." });

      return updated;
    }),

  resolveEscalation: protectedProcedure
    .input(z.object({
      escalationId: z.number().int(),
      status: z.enum(["actioned", "declined", "expired"]),
      outcome: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency escalation is temporarily unavailable" });

      const [escalation] = await db.select().from(escalations).where(eq(escalations.id, input.escalationId)).limit(1);
      if (!escalation) throw new TRPCError({ code: "NOT_FOUND", message: "Escalation not found." });

      // Same fix as acknowledgeEscalation, same reason.
      if (ctx.user.role !== "admin" && escalation.targetOrganizationId) {
        await requireOrgAccess(db, ctx.user.id, escalation.targetOrganizationId, "viewer");
      } else if (ctx.user.role !== "admin" && !escalation.targetOrganizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "This escalation has no canonical target organization -- only an admin can resolve it." });
      }

      if (escalation.requiresAuthorization && !escalation.authorizedAt) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "This escalation requires human authorization before it can be resolved." });
      }

      const [updated] = await db
        .update(escalations)
        .set({ status: input.status, outcome: input.outcome, updatedAt: new Date() })
        .where(eq(escalations.id, input.escalationId))
        .returning();

      return updated;
    }),

  // ── Handover (migration 0089, Emergency Architecture phase 5) ───────────
  // Transfer of responsibility from one organization to another, or to a
  // hospital/facility -- Section 9's own requirement, previously nowhere
  // in this codebase. Same access pattern as escalateDimension: incident
  // owner, admin, or an active responder on this incident. toOrganizationId
  // is only set when the receiving party is a real canonical organization
  // already in the directory; otherwise toDescription (free text) is used
  // and never upgraded into a fabricated organization row.
  initiateHandover: protectedProcedure
    .input(z.object({
      dimensionId: z.number().int(),
      fromOrganizationId: z.number().int().optional(),
      fromResponseActionId: z.number().int().optional(),
      toOrganizationId: z.number().int().optional(),
      toDescription: z.string().optional(),
      handoverType: z.enum(["responder_to_responder", "responder_to_facility", "responder_to_family", "other"]).default("other"),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency handover is temporarily unavailable" });

      if (!input.toOrganizationId && !input.toDescription) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "A handover must name who it is being transferred to, either a known organization or a description." });
      }

      const incidentId = await resolveIncidentIdForDimension(db, input.dimensionId);
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, incidentId);

      const [handover] = await db.insert(handovers).values({
        dimensionId: input.dimensionId,
        fromOrganizationId: input.fromOrganizationId,
        fromResponseActionId: input.fromResponseActionId,
        toOrganizationId: input.toOrganizationId,
        toDescription: input.toDescription,
        handoverType: input.handoverType,
        initiatedByUserId: ctx.user.id,
        notes: input.notes,
      } as any).returning();

      return handover;
    }),

  // Who may acknowledge: a member of the receiving organization, or an
  // admin -- same pattern as acknowledgeEscalation. A handover with only a
  // free-text toDescription (no canonical receiving organization) can only
  // be acknowledged by an admin, for the same reason: there is no
  // organization to check membership against.
  acknowledgeHandover: protectedProcedure
    .input(z.object({ handoverId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency handover is temporarily unavailable" });

      const [handover] = await db.select().from(handovers).where(eq(handovers.id, input.handoverId)).limit(1);
      if (!handover) throw new TRPCError({ code: "NOT_FOUND", message: "Handover not found." });

      if (ctx.user.role !== "admin" && handover.toOrganizationId) {
        await requireOrgAccess(db, ctx.user.id, handover.toOrganizationId, "viewer");
      } else if (ctx.user.role !== "admin" && !handover.toOrganizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "This handover has no canonical receiving organization -- only an admin can acknowledge it." });
      }

      const [updated] = await db
        .update(handovers)
        .set({ status: "acknowledged", acknowledgedByUserId: ctx.user.id, acknowledgedAt: new Date(), updatedAt: new Date() })
        .where(eq(handovers.id, input.handoverId))
        .returning();

      return updated;
    }),

  listHandoversForDimension: protectedProcedure
    .input(z.object({ dimensionId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, input.dimensionId);
      return db.select().from(handovers).where(eq(handovers.dimensionId, input.dimensionId)).orderBy(asc(handovers.initiatedAt));
    }),

  // No public read of incident content -- owner or admin only. This is
  // the access-control gap the audit flagged for this table.
  //
  // Migration-free (0050): real per-dimension differential visibility,
  // the follow-up explicitly deferred in 0041/0042/0044's own comments,
  // built entirely on data that already existed --
  // incidentDimensions.privacyClassification, incidentSubjects.guardianUserId,
  // response_actions, organizationMemberships.
  //
  // The owner and an admin see everything, unfiltered -- unchanged.
  // Everyone else (a subject's guardian, or an active-responder org
  // member) previously couldn't call this at all; now they can, but see
  // only what they have real standing over: a guardian sees their own
  // subject's dimensions in full; a responder sees only the dimension(s)
  // their organization is actively responding to. A dimension marked
  // "standard" privacyClassification is visible to anyone with any
  // standing on the incident; "sensitive"/"restricted" dimensions are
  // visible only to the guardian of that specific subject or a responder
  // actively assigned to that specific dimension. Excluded dimensions and
  // subjects are omitted from the response entirely -- "unauthorized
  // users receive denial/restricted/redacted results rather than hidden
  // frontend controls" (checklist), enforced server-side, not by a UI
  // that simply doesn't render a button.
  getIncident: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      const [incident] = await db.select().from(incidents).where(eq(incidents.id, input.id)).limit(1);
      if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: "Incident not found." });

      const subjects = await db.select().from(incidentSubjects).where(eq(incidentSubjects.incidentId, incident.id));
      const subjectIds = subjects.map((s) => s.id);
      const dimensions = subjectIds.length
        ? await db.select().from(incidentDimensions).where(inArray(incidentDimensions.subjectId, subjectIds))
        : [];

      const isOwnerOrAdmin = incident.reportedByUserId === ctx.user.id || ctx.user.role === "admin";
      if (isOwnerOrAdmin) {
        return {
          ...incident,
          subjects: subjects.map((s) => ({ ...s, dimensions: dimensions.filter((d) => d.subjectId === s.id) })),
        };
      }

      const guardianSubjectIds = new Set(subjects.filter((s) => s.guardianUserId === ctx.user.id).map((s) => s.id));

      const responderDimensionIds = new Set<number>();
      const dimensionIds = dimensions.map((d) => d.id);
      if (dimensionIds.length) {
        const myMemberships = await db
          .select({ organizationId: organizationMemberships.organizationId })
          .from(organizationMemberships)
          .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")));
        const myOrgIds = new Set(myMemberships.map((m) => m.organizationId));
        if (myOrgIds.size) {
          const myResponses = await db
            .select({ dimensionId: responseActions.dimensionId, organizationId: responseActions.organizationId })
            .from(responseActions)
            .where(inArray(responseActions.dimensionId, dimensionIds));
          for (const r of myResponses) {
            if (myOrgIds.has(r.organizationId)) responderDimensionIds.add(r.dimensionId);
          }
        }
      }

      if (guardianSubjectIds.size === 0 && responderDimensionIds.size === 0) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this incident." });
      }

      const visibleSubjects = subjects
        .map((s) => {
          const subjectDimensions = dimensions.filter((d) => d.subjectId === s.id).filter((d) =>
            d.privacyClassification === "standard" || guardianSubjectIds.has(s.id) || responderDimensionIds.has(d.id)
          );
          return { ...s, dimensions: subjectDimensions };
        })
        .filter((s) => guardianSubjectIds.has(s.id) || s.dimensions.length > 0);

      return { ...incident, subjects: visibleSubjects };
    }),

  // ── Unified incident timeline (Emergency Architecture, multi-phase pass) ─
  // Section 12's "Reported -> Acknowledged -> Dispatched -> Arrived ->
  // Handover -> Resolved" requirement, built by assembling the real
  // timestamps that already exist scattered across incidents/
  // incidentSubjects/incidentDimensions/responseActions/
  // institutionalReports/externalReferences/communications/escalations --
  // no new event table, no synthesized timestamp. A timestamp that was
  // never set (a report never acknowledged, a comm never delivered) simply
  // never produces an event, matching this codebase's "never infer a fact
  // from missing data" discipline throughout.
  //
  // Visibility rule is a deliberate duplicate of getIncident's own
  // differential-visibility computation just above (Section 21: a
  // responder org assigned to one dimension must not see another
  // dimension's sensitive events just because both share an incident),
  // not refactored out of getIncident to avoid touching that already-
  // tested procedure's exact behavior for an unrelated change.
  getIncidentTimeline: protectedProcedure
    .input(z.object({ incidentId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency reporting is temporarily unavailable" });

      const [incident] = await db.select().from(incidents).where(eq(incidents.id, input.incidentId)).limit(1);
      if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: "Incident not found." });

      const subjects = await db.select().from(incidentSubjects).where(eq(incidentSubjects.incidentId, incident.id));
      const subjectIds = subjects.map((s) => s.id);
      const dimensions = subjectIds.length
        ? await db.select().from(incidentDimensions).where(inArray(incidentDimensions.subjectId, subjectIds))
        : [];

      const isOwnerOrAdmin = incident.reportedByUserId === ctx.user.id || ctx.user.role === "admin";
      const guardianSubjectIds = new Set(subjects.filter((s) => s.guardianUserId === ctx.user.id).map((s) => s.id));
      const responderDimensionIds = new Set<number>();
      const dimensionIds = dimensions.map((d) => d.id);
      if (!isOwnerOrAdmin && dimensionIds.length) {
        const myMemberships = await db
          .select({ organizationId: organizationMemberships.organizationId })
          .from(organizationMemberships)
          .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")));
        const myOrgIds = new Set(myMemberships.map((m) => m.organizationId));
        if (myOrgIds.size) {
          const myResponses = await db
            .select({ dimensionId: responseActions.dimensionId, organizationId: responseActions.organizationId })
            .from(responseActions)
            .where(inArray(responseActions.dimensionId, dimensionIds));
          for (const r of myResponses) {
            if (myOrgIds.has(r.organizationId)) responderDimensionIds.add(r.dimensionId);
          }
        }
      }

      if (!isOwnerOrAdmin && guardianSubjectIds.size === 0 && responderDimensionIds.size === 0) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this incident." });
      }

      const visibleDimensions = isOwnerOrAdmin
        ? dimensions
        : dimensions.filter((d) => d.privacyClassification === "standard" || guardianSubjectIds.has(d.subjectId) || responderDimensionIds.has(d.id));
      const visibleDimensionIds = visibleDimensions.map((d) => d.id);
      const visibleSubjectIds = new Set(
        isOwnerOrAdmin
          ? subjectIds
          : subjects.filter((s) => guardianSubjectIds.has(s.id) || visibleDimensions.some((d) => d.subjectId === s.id)).map((s) => s.id),
      );

      type TimelineEvent = {
        timestamp: Date;
        eventType: string;
        label: string;
        organizationName: string | null;
        source: string;
      };
      const events: TimelineEvent[] = [];

      // Incident-wide lifecycle -- visible to anyone with any access at all.
      if (incident.createdAt) events.push({ timestamp: incident.createdAt, eventType: "incident_reported", label: "Incident reported", organizationName: null, source: "citizen_report" });
      if (incident.acknowledgedAt) events.push({ timestamp: incident.acknowledgedAt, eventType: "incident_acknowledged", label: "Incident acknowledged", organizationName: null, source: "system" });
      if (incident.resolvedAt) events.push({ timestamp: incident.resolvedAt, eventType: "incident_resolved", label: "Incident resolved", organizationName: null, source: "system" });
      if (incident.closedAt) events.push({ timestamp: incident.closedAt, eventType: "incident_closed", label: "Incident closed", organizationName: null, source: "system" });

      for (const s of subjects) {
        if (!visibleSubjectIds.has(s.id)) continue;
        if (s.createdAt) events.push({ timestamp: s.createdAt, eventType: "person_added", label: `Person added${s.displayLabel ? `: ${s.displayLabel}` : ""} (${s.subjectType})`, organizationName: null, source: "case_management" });
      }

      for (const d of visibleDimensions) {
        if (d.openedAt) events.push({ timestamp: d.openedAt, eventType: "dimension_opened", label: "Case dimension opened", organizationName: null, source: "case_management" });
        if (d.closedAt) events.push({ timestamp: d.closedAt, eventType: "dimension_closed", label: "Case dimension closed", organizationName: null, source: "case_management" });
      }

      if (visibleDimensionIds.length) {
        const responses = await db.select().from(responseActions).where(inArray(responseActions.dimensionId, visibleDimensionIds));
        const escalationRows = await db.select().from(escalations).where(inArray(escalations.dimensionId, visibleDimensionIds));
        const handoverRows = await db.select().from(handovers).where(inArray(handovers.dimensionId, visibleDimensionIds));
        const reports = await db.select().from(institutionalReports).where(inArray(institutionalReports.dimensionId, visibleDimensionIds));
        const reportIds = reports.map((r) => r.id);
        const refs = reportIds.length ? await db.select().from(externalReferences).where(inArray(externalReferences.institutionalReportId, reportIds)) : await Promise.resolve([]);
        const comms = await db.select().from(communications).where(
          or(eq(communications.incidentId, incident.id), inArray(communications.dimensionId, visibleDimensionIds)),
        );
        // A comm row with a dimensionId NOT in the visible set (belongs to a
        // sensitive dimension this viewer cannot see) must be excluded even
        // though the OR above matched it via incidentId.
        const visibleComms = comms.filter((c) => c.dimensionId === null || visibleDimensionIds.includes(c.dimensionId));

        const orgIds = [...new Set([
          ...responses.map((r) => r.organizationId),
          ...escalationRows.map((e) => e.targetOrganizationId).filter((id): id is number => id !== null),
          ...visibleComms.map((c) => c.recipientOrganizationId).filter((id): id is number => id !== null),
          ...handoverRows.map((h) => h.fromOrganizationId).filter((id): id is number => id !== null),
          ...handoverRows.map((h) => h.toOrganizationId).filter((id): id is number => id !== null),
        ])];
        const orgRows = orgIds.length ? await db.select().from(organizations).where(inArray(organizations.id, orgIds)) : await Promise.resolve([]);
        const orgNameById = new Map<number, string | null>(orgRows.map((o) => [o.id, o.canonicalName]));

        for (const r of responses) {
          const orgName = orgNameById.get(r.organizationId) ?? null;
          if (r.assignedAt) events.push({ timestamp: r.assignedAt, eventType: "responder_assigned", label: "Responder assigned", organizationName: orgName, source: "dispatch" });
          if (r.dispatchedAt) events.push({ timestamp: r.dispatchedAt, eventType: "responder_dispatched", label: "Responder dispatched", organizationName: orgName, source: "dispatch" });
          if (r.onSceneAt) events.push({ timestamp: r.onSceneAt, eventType: "responder_arrived", label: "Responder arrived on scene", organizationName: orgName, source: "dispatch" });
          if (r.completedAt) {
            const verb = r.status === "cancelled" ? "cancelled" : r.status === "declined" ? "declined" : "completed";
            events.push({ timestamp: r.completedAt, eventType: "response_" + verb, label: `Response ${verb}`, organizationName: orgName, source: "dispatch" });
          }
        }

        for (const e of escalationRows) {
          const orgName = e.targetOrganizationId ? orgNameById.get(e.targetOrganizationId) ?? null : null;
          if (e.createdAt) events.push({ timestamp: e.createdAt, eventType: "escalation_raised", label: `Escalation raised (${e.trigger})`, organizationName: orgName, source: "escalation" });
          if (e.authorizedAt) events.push({ timestamp: e.authorizedAt, eventType: "escalation_authorized", label: "Escalation authorized", organizationName: orgName, source: "escalation" });
          if (e.acknowledgedAt) events.push({ timestamp: e.acknowledgedAt, eventType: "escalation_acknowledged", label: "Escalation acknowledged", organizationName: orgName, source: "escalation" });
        }

        for (const h of handoverRows) {
          const fromName = h.fromOrganizationId ? orgNameById.get(h.fromOrganizationId) ?? null : null;
          const toName = h.toOrganizationId ? orgNameById.get(h.toOrganizationId) ?? null : h.toDescription;
          if (h.initiatedAt) events.push({ timestamp: h.initiatedAt, eventType: "handover_initiated", label: `Handover initiated${fromName ? ` from ${fromName}` : ""}${toName ? ` to ${toName}` : ""}`, organizationName: toName, source: "handover" });
          if (h.acknowledgedAt) events.push({ timestamp: h.acknowledgedAt, eventType: "handover_acknowledged", label: `Handover acknowledged${toName ? ` by ${toName}` : ""}`, organizationName: toName, source: "handover" });
        }

        for (const rep of reports) {
          const label = (suffix: string) => `${rep.institutionType} report ${suffix}`;
          if (rep.createdAt) events.push({ timestamp: rep.createdAt, eventType: "institutional_report_drafted", label: label("drafted"), organizationName: rep.targetInstitutionName, source: "institutional_reporting" });
          if (rep.submittedAt) events.push({ timestamp: rep.submittedAt, eventType: "institutional_report_submitted", label: label("submitted"), organizationName: rep.targetInstitutionName, source: "institutional_reporting" });
          if (rep.acknowledgedAt) events.push({ timestamp: rep.acknowledgedAt, eventType: "institutional_report_acknowledged", label: label("acknowledged"), organizationName: rep.targetInstitutionName, source: "institutional_reporting" });
          if (rep.closedAt) events.push({ timestamp: rep.closedAt, eventType: "institutional_report_closed", label: label("closed"), organizationName: rep.targetInstitutionName, source: "institutional_reporting" });
        }

        const reportById = new Map<number, typeof reports[number]>(reports.map((r) => [r.id, r]));
        for (const ref of refs) {
          const rep = reportById.get(ref.institutionalReportId);
          // isOfficial/environment stay visible in the label itself -- never
          // let a simulated reference read as a real one just because it's
          // sitting in a timeline (same discipline the reference row itself
          // already enforces structurally).
          const tag = ref.environment === "simulation" || !ref.isOfficial ? "SIMULATED: " : "";
          if (ref.issuedAt) events.push({ timestamp: ref.issuedAt, eventType: "official_reference_issued", label: `${tag}${ref.referenceType} issued: ${ref.referenceValue}`, organizationName: rep?.targetInstitutionName ?? null, source: "institutional_reporting" });
        }

        for (const c of visibleComms) {
          const orgName = c.recipientOrganizationId ? orgNameById.get(c.recipientOrganizationId) ?? null : null;
          if (c.sentAt) events.push({ timestamp: c.sentAt, eventType: "communication_sent", label: `Message sent via ${c.channel}`, organizationName: orgName, source: "communication" });
          if (c.deliveredAt) events.push({ timestamp: c.deliveredAt, eventType: "communication_delivered", label: `Message delivered via ${c.channel}`, organizationName: orgName, source: "communication" });
          if (c.acknowledgedAt) events.push({ timestamp: c.acknowledgedAt, eventType: "communication_acknowledged", label: `Message acknowledged via ${c.channel}`, organizationName: orgName, source: "communication" });
          if (c.failedAt) events.push({ timestamp: c.failedAt, eventType: "communication_failed", label: `Message failed via ${c.channel}${c.failureReason ? `: ${c.failureReason}` : ""}`, organizationName: orgName, source: "communication" });
        }
      }

      events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      return { incidentId: incident.id, events };
    }),

  listMyIncidents: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(incidents).where(eq(incidents.reportedByUserId, ctx.user.id)).orderBy(asc(incidents.createdAt));
  }),

  // Migration 0041: keyed to an incident DIMENSION, not the whole incident
  // -- so different dimensions of the same incident can have different
  // responders, and one org's response is scoped to what it's actually
  // responding to.
  assignResponse: protectedProcedure
    .input(z.object({
      dimensionId: z.number().int(),
      organizationId: z.number().int(),
      capabilityKey: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency response is temporarily unavailable" });

      // Admin override: organization_memberships has 0 rows in production
      // (documented repeatedly across this Emergency Architecture sequence),
      // so requiring org membership alone would mean literally nobody --
      // not even an admin -- could ever assign a responder. An admin
      // coordinating on the platform's behalf gets the same standing an
      // active org member would, mirroring authorizeEscalation/
      // approvePublicAlert/reviewCandidateMatch already being admin-capable
      // without requiring org membership.
      if (ctx.user.role !== "admin") {
        await requireOrgAccess(db, ctx.user.id, input.organizationId, "editor");
      }

      const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, input.dimensionId)).limit(1);
      if (!dimension) throw new TRPCError({ code: "NOT_FOUND", message: "Incident dimension not found." });

      const [capability] = await db.select().from(capabilities).where(eq(capabilities.key, input.capabilityKey)).limit(1);
      if (!capability) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown capability." });

      // The application-layer check migration 0037's own comment
      // deliberately deferred to this layer: the organization must
      // actually hold an active claim for the capability it's being
      // assigned to respond with.
      const [claim] = await db
        .select()
        .from(organizationCapabilities)
        .where(and(
          eq(organizationCapabilities.organizationId, input.organizationId),
          eq(organizationCapabilities.capabilityId, capability.id),
          eq(organizationCapabilities.isActive, true),
        ))
        .limit(1);
      if (!claim) throw new TRPCError({ code: "BAD_REQUEST", message: "This organization has no active claim for that capability." });

      const [action] = await db.insert(responseActions).values({
        dimensionId: input.dimensionId,
        organizationId: input.organizationId,
        capabilityId: capability.id,
        assignedByUserId: ctx.user.id,
      } as any).returning();

      return action;
    }),

  updateResponseStatus: protectedProcedure
    .input(z.object({
      responseActionId: z.number().int(),
      status: z.enum(["assigned", "dispatched", "on_scene", "completed", "cancelled", "declined"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency response is temporarily unavailable" });

      const [action] = await db.select().from(responseActions).where(eq(responseActions.id, input.responseActionId)).limit(1);
      if (!action) throw new TRPCError({ code: "NOT_FOUND", message: "Response action not found." });

      // Same admin override as assignResponse, and for the same reason.
      if (ctx.user.role !== "admin") {
        await requireOrgAccess(db, ctx.user.id, action.organizationId, "editor");
      }

      if ((TERMINAL_RESPONSE_STATUSES as readonly string[]).includes(action.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `This response is already ${action.status} and cannot be changed further.` });
      }

      const timestampField: Record<string, "dispatchedAt" | "onSceneAt" | "completedAt" | undefined> = {
        dispatched: "dispatchedAt",
        on_scene: "onSceneAt",
        completed: "completedAt",
      };
      const field = timestampField[input.status];

      const [updated] = await db
        .update(responseActions)
        .set({
          status: input.status,
          updatedAt: new Date(),
          ...(field ? { [field]: new Date() } : {}),
        } as any)
        .where(eq(responseActions.id, input.responseActionId))
        .returning();

      return updated;
    }),

  // Backs the admin console's per-dimension response list -- assignResponse
  // and rankRespondersForDimension both existed, but there was no way to
  // see or act on a response_actions row once created (its id was never
  // surfaced back to the caller after the initial assignment).
  listResponseActionsForDimension: protectedProcedure
    .input(z.object({ dimensionId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      const incidentId = await resolveIncidentIdForDimension(db, input.dimensionId);
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, incidentId);

      const rows = await db
        .select({ action: responseActions, canonicalName: organizations.canonicalName })
        .from(responseActions)
        .leftJoin(organizations, eq(organizations.id, responseActions.organizationId))
        .where(eq(responseActions.dimensionId, input.dimensionId));
      return rows.map((r) => ({ ...r.action, canonicalName: r.canonicalName }));
    }),

  // Migration 0046: Public Alerts. A deliberately curated, human-approved
  // derivative of an incident -- never a live read of incidents/subjects/
  // dimensions. draftPublicAlert reuses the same authorization as
  // addSubject/addDimension/escalateDimension (owner, admin, or active
  // responder); approve/revoke are deliberately admin-only, matching the
  // checklist's "public alerts require human approval" rule.
  // Migration 0049: a public alert whose dimension is 'gbv' is refused
  // outright -- the checklist's own precise rule. Missing children DO get
  // public alerts in reality, gated by the approval workflow below; GBV
  // specifically must never, for victim safety. Not a blanket ban on
  // alerts touching a minor.
  draftPublicAlert: protectedProcedure
    .input(z.object({
      incidentId: z.number().int(),
      dimensionId: z.number().int().optional(),
      dimensionTypeId: z.number().int().optional(),
      title: z.string().min(1),
      message: z.string().min(1),
      generalArea: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Public alerts are temporarily unavailable" });

      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, input.incidentId);

      let resolvedDimensionTypeId = input.dimensionTypeId;
      if (!resolvedDimensionTypeId && input.dimensionId) {
        const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, input.dimensionId)).limit(1);
        resolvedDimensionTypeId = dimension?.dimensionTypeId;
      }
      if (resolvedDimensionTypeId) {
        const [dimensionType] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.id, resolvedDimensionTypeId)).limit(1);
        if (dimensionType?.key === "gbv") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Public alerts are never available for gender-based violence dimensions, for victim safety." });
        }
      }

      const [alert] = await db.insert(publicAlerts).values({
        incidentId: input.incidentId,
        dimensionId: input.dimensionId,
        dimensionTypeId: input.dimensionTypeId,
        title: input.title,
        message: input.message,
        generalArea: input.generalArea,
        createdByUserId: ctx.user.id,
      } as any).returning();

      return alert;
    }),

  // Publishing requires an expiresAt -- either already on the draft or
  // provided here -- an alert with no expiry can never go out. This is
  // the real enforcement of "public alert can expire," not a documented
  // intention.
  approvePublicAlert: adminProcedure
    .input(z.object({ alertId: z.number().int(), expiresAt: z.date().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Public alerts are temporarily unavailable" });

      const [alert] = await db.select().from(publicAlerts).where(eq(publicAlerts.id, input.alertId)).limit(1);
      if (!alert) throw new TRPCError({ code: "NOT_FOUND", message: "Public alert not found." });

      // Defense in depth: re-check at publish time too, not just at draft
      // time -- the same GBV rule enforced in draftPublicAlert.
      if (alert.dimensionTypeId) {
        const [dimensionType] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.id, alert.dimensionTypeId)).limit(1);
        if (dimensionType?.key === "gbv") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Public alerts are never available for gender-based violence dimensions, for victim safety." });
        }
      }

      const expiresAt = input.expiresAt ?? alert.expiresAt;
      if (!expiresAt) throw new TRPCError({ code: "BAD_REQUEST", message: "Public alerts must have an expiry before they can be published." });

      const [updated] = await db
        .update(publicAlerts)
        .set({
          status: "published",
          approvedByUserId: ctx.user.id,
          approvedAt: new Date(),
          publishedAt: new Date(),
          expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(publicAlerts.id, input.alertId))
        .returning();

      // Notification-architecture integration: a published public alert
      // must reach the central notification center/bell, not only the
      // on-page PublicAlertsBanner. No real per-user location data exists
      // to target this precisely (generalArea is free text) -- broadcast
      // to all registered users rather than fabricate a jurisdiction match.
      if (updated) {
        await publishBroadcastCivicNotification({
          notificationType: "public_alert_published",
          title: updated.title,
          body: updated.message,
          priority: "urgent",
          entityType: "public_alert",
          entityId: String(updated.id),
          actionUrl: "/emergency",
        });
      }

      return updated;
    }),

  revokePublicAlert: adminProcedure
    .input(z.object({ alertId: z.number().int(), revocationReason: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Public alerts are temporarily unavailable" });

      const [updated] = await db
        .update(publicAlerts)
        .set({
          status: "revoked",
          revokedByUserId: ctx.user.id,
          revokedAt: new Date(),
          revocationReason: input.revocationReason,
          updatedAt: new Date(),
        })
        .where(eq(publicAlerts.id, input.alertId))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Public alert not found." });

      return updated;
    }),

  // Citizen-facing. Narrow, explicit field selection -- never select(*) --
  // so an internal-only column can never leak here by accident. Published
  // and not past its own expiresAt only; a draft or revoked alert is
  // never returned, not even to a caller who somehow knows its id.
  listPublicAlerts: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select({
        id: publicAlerts.id,
        title: publicAlerts.title,
        message: publicAlerts.message,
        generalArea: publicAlerts.generalArea,
        dimensionTypeId: publicAlerts.dimensionTypeId,
        publishedAt: publicAlerts.publishedAt,
        expiresAt: publicAlerts.expiresAt,
      })
      .from(publicAlerts)
      .where(and(
        eq(publicAlerts.status, "published"),
        or(isNull(publicAlerts.expiresAt), gt(publicAlerts.expiresAt, new Date())),
      ))
      .orderBy(asc(publicAlerts.publishedAt));
  }),

  getPublicAlert: publicProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Public alerts are temporarily unavailable" });

      const [alert] = await db
        .select({
          id: publicAlerts.id,
          title: publicAlerts.title,
          message: publicAlerts.message,
          generalArea: publicAlerts.generalArea,
          dimensionTypeId: publicAlerts.dimensionTypeId,
          publishedAt: publicAlerts.publishedAt,
          expiresAt: publicAlerts.expiresAt,
        })
        .from(publicAlerts)
        .where(and(
          eq(publicAlerts.id, input.id),
          eq(publicAlerts.status, "published"),
          or(isNull(publicAlerts.expiresAt), gt(publicAlerts.expiresAt, new Date())),
        ))
        .limit(1);
      // NOT_FOUND, never FORBIDDEN -- a draft/revoked/expired alert's
      // existence is not disclosed to an unauthenticated caller.
      if (!alert) throw new TRPCError({ code: "NOT_FOUND", message: "Public alert not found." });

      return alert;
    }),

  // Full-fidelity administrative view -- every field, every status.
  adminListAlerts: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(publicAlerts).orderBy(asc(publicAlerts.createdAt));
  }),

  // Admin oversight console (the frontend surface that was missing for
  // every procedure below listCategories/listContacts): a citizen could
  // report an incident with zero backend consumer to see it. These three
  // mirror adminListAlerts' pattern -- full-fidelity, unfiltered, newest
  // first; the frontend applies its own status filtering.
  adminListIncidents: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(incidents).orderBy(desc(incidents.createdAt));
  }),

  adminListEscalations: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(escalations).orderBy(desc(escalations.createdAt));
  }),

  adminListCandidateMatches: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(missingPersonCandidateMatches).orderBy(desc(missingPersonCandidateMatches.createdAt));
  }),

  // Back proposeCandidateMatch's admin console UI -- without these, an
  // admin has no way to browse open missing/found cases to link, so
  // proposeCandidateMatch (real, tested since migration 0048) had no
  // reachable UI path at all and the whole matching workflow was
  // API-only.
  adminListMissingPersonCases: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(missingPersonCases).orderBy(desc(missingPersonCases.createdAt));
  }),

  adminListFoundPersonCases: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(foundPersonCases).orderBy(desc(foundPersonCases.createdAt));
  }),

  // Migration 0047: Communication. No real provider is wired in -- this
  // never auto-advances past "queued." See the migration/schema comments
  // for why that is deliberate, not a gap.
  queueCommunication: protectedProcedure
    .input(z.object({
      incidentId: z.number().int(),
      dimensionId: z.number().int().optional(),
      responseActionId: z.number().int().optional(),
      channel: z.enum(["sms", "whatsapp", "voice", "push", "email"]),
      recipientType: z.enum(["citizen", "organization"]),
      recipientUserId: z.number().int().optional(),
      recipientOrganizationId: z.number().int().optional(),
      messageContent: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency communication is temporarily unavailable" });

      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, input.incidentId);

      const [record] = await db.insert(communications).values({
        incidentId: input.incidentId,
        dimensionId: input.dimensionId,
        responseActionId: input.responseActionId,
        channel: input.channel,
        recipientType: input.recipientType,
        recipientUserId: input.recipientUserId,
        recipientOrganizationId: input.recipientOrganizationId,
        messageContent: input.messageContent,
        status: "queued",
        queuedAt: new Date(),
        createdByUserId: ctx.user.id,
      } as any).returning();

      return record;
    }),

  // Deliberately admin-only, standing in for a real provider webhook that
  // doesn't exist yet. Moving to "sent" or "delivered" requires a
  // providerReference; moving to "failed" requires a failureReason. This
  // is the one place in the whole Emergency model where a status
  // transition is hard-blocked by a missing field, precisely because this
  // is the one place the checklist explicitly forbids fabrication.
  recordDeliveryUpdate: adminProcedure
    .input(z.object({
      communicationId: z.number().int(),
      status: z.enum(["sent", "delivered", "failed"]),
      providerReference: z.string().optional(),
      failureReason: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency communication is temporarily unavailable" });

      if ((input.status === "sent" || input.status === "delivered") && !input.providerReference) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "A real provider reference is required to record a message as sent or delivered." });
      }
      if (input.status === "failed" && !input.failureReason) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "A failure reason is required to record a message as failed." });
      }

      const timestampField: Record<string, "sentAt" | "deliveredAt" | "failedAt"> = {
        sent: "sentAt", delivered: "deliveredAt", failed: "failedAt",
      };

      const [updated] = await db
        .update(communications)
        .set({
          status: input.status,
          providerReference: input.providerReference,
          failureReason: input.failureReason,
          updatedAt: new Date(),
          [timestampField[input.status]]: new Date(),
        } as any)
        .where(eq(communications.id, input.communicationId))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Communication not found." });

      return updated;
    }),

  // A human at the recipient organization actually engaging with the
  // message -- distinct from, and only reachable after, provider-confirmed
  // delivery. A citizen recipient acknowledges as themselves.
  acknowledgeCommunication: protectedProcedure
    .input(z.object({ communicationId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency communication is temporarily unavailable" });

      const [record] = await db.select().from(communications).where(eq(communications.id, input.communicationId)).limit(1);
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "Communication not found." });

      if (record.status !== "delivered") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Only a delivered message can be acknowledged." });
      }

      if (record.recipientOrganizationId) {
        await requireOrgAccess(db, ctx.user.id, record.recipientOrganizationId, "viewer");
      } else if (record.recipientUserId) {
        if (record.recipientUserId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only the recipient or an admin can acknowledge this message." });
        }
      } else if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "This communication has no canonical recipient -- only an admin can acknowledge it." });
      }

      const [updated] = await db
        .update(communications)
        .set({ status: "acknowledged", acknowledgedByUserId: ctx.user.id, acknowledgedAt: new Date(), updatedAt: new Date() })
        .where(eq(communications.id, input.communicationId))
        .returning();

      return updated;
    }),

  // Only from "failed," capped at 3 attempts -- resets to "queued," never
  // fabricates a successful send.
  retryCommunication: protectedProcedure
    .input(z.object({ communicationId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency communication is temporarily unavailable" });

      const [record] = await db.select().from(communications).where(eq(communications.id, input.communicationId)).limit(1);
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "Communication not found." });
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, record.incidentId);

      if (record.status !== "failed") throw new TRPCError({ code: "BAD_REQUEST", message: "Only a failed message can be retried." });
      if (record.retryCount >= 3) throw new TRPCError({ code: "BAD_REQUEST", message: "This message has already reached its retry limit." });

      const [updated] = await db
        .update(communications)
        .set({
          status: "queued", queuedAt: new Date(), retryCount: record.retryCount + 1,
          failedAt: null, failureReason: null, updatedAt: new Date(),
        })
        .where(eq(communications.id, input.communicationId))
        .returning();

      return updated;
    }),

  // A new communication on a different channel, explicitly recorded as a
  // fallback attempt for an earlier failed one -- e.g. SMS failed, fall
  // back to voice.
  createFallbackCommunication: protectedProcedure
    .input(z.object({
      originalCommunicationId: z.number().int(),
      channel: z.enum(["sms", "whatsapp", "voice", "push", "email"]),
      messageContent: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Emergency communication is temporarily unavailable" });

      const [original] = await db.select().from(communications).where(eq(communications.id, input.originalCommunicationId)).limit(1);
      if (!original) throw new TRPCError({ code: "NOT_FOUND", message: "Original communication not found." });
      if (original.status !== "failed") throw new TRPCError({ code: "BAD_REQUEST", message: "A fallback can only be created for a failed communication." });
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, original.incidentId);

      const [fallback] = await db.insert(communications).values({
        incidentId: original.incidentId,
        dimensionId: original.dimensionId,
        responseActionId: original.responseActionId,
        channel: input.channel,
        recipientType: original.recipientType,
        recipientUserId: original.recipientUserId,
        recipientOrganizationId: original.recipientOrganizationId,
        messageContent: input.messageContent,
        status: "queued",
        queuedAt: new Date(),
        fallbackForId: original.id,
        createdByUserId: ctx.user.id,
      } as any).returning();

      return fallback;
    }),

  listCommunications: protectedProcedure
    .input(z.object({ incidentId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, input.incidentId);
      return db.select().from(communications).where(eq(communications.incidentId, input.incidentId)).orderBy(asc(communications.createdAt));
    }),

  // Migration 0048: Missing Persons. Never publicly listed -- any public-
  // facing derivative goes through draftPublicAlert/approvePublicAlert,
  // same as everything else in this router.
  reportMissingPerson: protectedProcedure
    .input(z.object({
      incidentSubjectId: z.number().int(),
      fullName: z.string().optional(),
      description: z.string().optional(),
      lastSeenDescription: z.string().optional(),
      lastSeenAt: z.date().optional(),
      isMinor: z.boolean().optional(),
      guardianUserId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Missing person reporting is temporarily unavailable" });

      const incidentId = await resolveIncidentIdForSubject(db, input.incidentSubjectId);
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, incidentId);

      const [record] = await db.insert(missingPersonCases).values({
        incidentSubjectId: input.incidentSubjectId,
        reportedByUserId: ctx.user.id,
        fullName: input.fullName,
        description: input.description,
        lastSeenDescription: input.lastSeenDescription,
        lastSeenAt: input.lastSeenAt,
        isMinor: input.isMinor ?? false,
        guardianUserId: input.guardianUserId,
      } as any).returning();

      return record;
    }),

  reportFoundPerson: protectedProcedure
    .input(z.object({
      incidentSubjectId: z.number().int(),
      description: z.string().optional(),
      foundLocationDescription: z.string().optional(),
      foundAt: z.date().optional(),
      isMinor: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Found person reporting is temporarily unavailable" });

      const incidentId = await resolveIncidentIdForSubject(db, input.incidentSubjectId);
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, incidentId);

      const [record] = await db.insert(foundPersonCases).values({
        incidentSubjectId: input.incidentSubjectId,
        foundByUserId: ctx.user.id,
        description: input.description,
        foundLocationDescription: input.foundLocationDescription,
        foundAt: input.foundAt,
        isMinor: input.isMinor ?? false,
      } as any).returning();

      return record;
    }),

  // No algorithmic matching of any kind -- the caller explicitly names
  // both cases. Authorization: admin, someone genuinely involved in the
  // missing case (reporter or guardian), or whoever found the person.
  proposeCandidateMatch: protectedProcedure
    .input(z.object({
      missingPersonCaseId: z.number().int(),
      foundPersonCaseId: z.number().int(),
      matchNotes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Missing person reporting is temporarily unavailable" });

      const [missingCase] = await db.select().from(missingPersonCases).where(eq(missingPersonCases.id, input.missingPersonCaseId)).limit(1);
      if (!missingCase) throw new TRPCError({ code: "NOT_FOUND", message: "Missing person case not found." });
      const [foundCase] = await db.select().from(foundPersonCases).where(eq(foundPersonCases.id, input.foundPersonCaseId)).limit(1);
      if (!foundCase) throw new TRPCError({ code: "NOT_FOUND", message: "Found person case not found." });

      const involved = ctx.user.role === "admin"
        || ctx.user.id === missingCase.reportedByUserId || ctx.user.id === missingCase.guardianUserId
        || ctx.user.id === foundCase.foundByUserId;
      if (!involved) throw new TRPCError({ code: "FORBIDDEN", message: "You are not party to either case." });

      const [match] = await db.insert(missingPersonCandidateMatches).values({
        missingPersonCaseId: input.missingPersonCaseId,
        foundPersonCaseId: input.foundPersonCaseId,
        suggestedByUserId: ctx.user.id,
        matchNotes: input.matchNotes,
      } as any).returning();

      await db.update(missingPersonCases).set({ status: "candidate_matched", updatedAt: new Date() })
        .where(and(eq(missingPersonCases.id, input.missingPersonCaseId), eq(missingPersonCases.status, "open")));
      await db.update(foundPersonCases).set({ status: "candidate_matched", updatedAt: new Date() })
        .where(and(eq(foundPersonCases.id, input.foundPersonCaseId), eq(foundPersonCases.status, "open")));

      return match;
    }),

  // Deliberately admin-only. A rejected match is never deleted -- no
  // delete procedure exists for this table, by design.
  reviewCandidateMatch: adminProcedure
    .input(z.object({
      matchId: z.number().int(),
      status: z.enum(["confirmed", "rejected"]),
      rejectionReason: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Missing person reporting is temporarily unavailable" });

      if (input.status === "rejected" && !input.rejectionReason) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "A rejection reason is required." });
      }

      const [updated] = await db
        .update(missingPersonCandidateMatches)
        .set({ status: input.status, rejectionReason: input.rejectionReason, reviewedByUserId: ctx.user.id, reviewedAt: new Date(), updatedAt: new Date() })
        .where(eq(missingPersonCandidateMatches.id, input.matchId))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Candidate match not found." });

      return updated;
    }),

  // Deliberately admin-only -- "reunification requires proper
  // verification." Guardian verification is enforced here, not just
  // documented, specifically when the missing-person case is isMinor.
  recordReunification: adminProcedure
    .input(z.object({
      missingPersonCaseId: z.number().int(),
      foundPersonCaseId: z.number().int(),
      candidateMatchId: z.number().int().optional(),
      guardianVerifiedByUserId: z.number().int().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Missing person reporting is temporarily unavailable" });

      const [missingCase] = await db.select().from(missingPersonCases).where(eq(missingPersonCases.id, input.missingPersonCaseId)).limit(1);
      if (!missingCase) throw new TRPCError({ code: "NOT_FOUND", message: "Missing person case not found." });

      if (input.candidateMatchId) {
        const [match] = await db.select().from(missingPersonCandidateMatches).where(eq(missingPersonCandidateMatches.id, input.candidateMatchId)).limit(1);
        if (!match || match.status !== "confirmed") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "The referenced candidate match must be confirmed before reunification." });
        }
      }

      if (missingCase.isMinor && !input.guardianVerifiedByUserId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Guardian verification is required to reunify a minor." });
      }

      const [reunification] = await db.insert(reunifications).values({
        missingPersonCaseId: input.missingPersonCaseId,
        foundPersonCaseId: input.foundPersonCaseId,
        candidateMatchId: input.candidateMatchId,
        verifiedByUserId: ctx.user.id,
        guardianVerifiedByUserId: input.guardianVerifiedByUserId,
        notes: input.notes,
      } as any).returning();

      await db.update(missingPersonCases).set({ status: "reunified", updatedAt: new Date() }).where(eq(missingPersonCases.id, input.missingPersonCaseId));
      await db.update(foundPersonCases).set({ status: "reunified", updatedAt: new Date() }).where(eq(foundPersonCases.id, input.foundPersonCaseId));

      return reunification;
    }),

  // Merges never delete -- the original row is retained, marked 'merged',
  // and pointed at its canonical case.
  mergeMissingPersonCase: adminProcedure
    .input(z.object({ caseId: z.number().int(), mergeIntoId: z.number().int() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Missing person reporting is temporarily unavailable" });
      if (input.caseId === input.mergeIntoId) throw new TRPCError({ code: "BAD_REQUEST", message: "A case cannot be merged into itself." });

      const [target] = await db.select().from(missingPersonCases).where(eq(missingPersonCases.id, input.mergeIntoId)).limit(1);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Target case not found." });

      const [updated] = await db
        .update(missingPersonCases)
        .set({ status: "merged", mergedIntoId: input.mergeIntoId, updatedAt: new Date() })
        .where(eq(missingPersonCases.id, input.caseId))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Case not found." });

      return updated;
    }),

  mergeFoundPersonCase: adminProcedure
    .input(z.object({ caseId: z.number().int(), mergeIntoId: z.number().int() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Found person reporting is temporarily unavailable" });
      if (input.caseId === input.mergeIntoId) throw new TRPCError({ code: "BAD_REQUEST", message: "A case cannot be merged into itself." });

      const [target] = await db.select().from(foundPersonCases).where(eq(foundPersonCases.id, input.mergeIntoId)).limit(1);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Target case not found." });

      const [updated] = await db
        .update(foundPersonCases)
        .set({ status: "merged", mergedIntoId: input.mergeIntoId, updatedAt: new Date() })
        .where(eq(foundPersonCases.id, input.caseId))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Case not found." });

      return updated;
    }),

  // Not publicly listable -- owner, guardian, or admin only.
  getMissingPersonCase: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Missing person reporting is temporarily unavailable" });

      const [record] = await db.select().from(missingPersonCases).where(eq(missingPersonCases.id, input.id)).limit(1);
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "Case not found." });

      const authorized = ctx.user.role === "admin" || ctx.user.id === record.reportedByUserId || ctx.user.id === record.guardianUserId;
      if (!authorized) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this case." });

      return record;
    }),

  // Mirrors listMyIncidents' pattern -- the "My Emergency Reports" tracking
  // view needs this to resolve a reporter's or guardian's missing-person
  // cases without knowing case ids up front.
  listMyMissingPersonCases: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db
      .select({ case: missingPersonCases, incidentId: incidentSubjects.incidentId })
      .from(missingPersonCases)
      .innerJoin(incidentSubjects, eq(missingPersonCases.incidentSubjectId, incidentSubjects.id))
      .where(or(eq(missingPersonCases.reportedByUserId, ctx.user.id), eq(missingPersonCases.guardianUserId, ctx.user.id)))
      .orderBy(asc(missingPersonCases.createdAt));
    return rows.map((r) => ({ ...r.case, incidentId: r.incidentId }));
  }),

  // Migration 0050: an organization reporting its own current operational
  // state -- a real, legitimate signal, not a live sensor feed. Upserts
  // the organization's single current-status row.
  updateOrganizationOperationalStatus: protectedProcedure
    .input(z.object({
      organizationId: z.number().int(),
      status: z.enum(["open", "closed", "limited", "unknown"]),
      capacityStatus: z.enum(["available", "limited", "full", "unknown"]),
      sourceName: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Serviceability reporting is temporarily unavailable" });

      if (ctx.user.role !== "admin") {
        await requireOrgAccess(db, ctx.user.id, input.organizationId, "editor");
      }

      const [existing] = await db.select().from(organizationOperationalStatus).where(eq(organizationOperationalStatus.organizationId, input.organizationId)).limit(1);

      if (existing) {
        const [updated] = await db
          .update(organizationOperationalStatus)
          .set({
            status: input.status, capacityStatus: input.capacityStatus, sourceName: input.sourceName,
            updatedByUserId: ctx.user.id, updatedAt: new Date(),
          })
          .where(eq(organizationOperationalStatus.id, existing.id))
          .returning();
        return updated;
      }

      const [created] = await db.insert(organizationOperationalStatus).values({
        organizationId: input.organizationId, status: input.status, capacityStatus: input.capacityStatus,
        sourceName: input.sourceName, updatedByUserId: ctx.user.id,
      } as any).returning();
      return created;
    }),

  // Migration 0050: serviceability ranking for a dimension. Every factor
  // the checklist names is returned separately and labeled honestly --
  // capability match (why this org is a candidate at all), operational
  // status and capacity (self-reported, "unknown" when never reported --
  // never fabricated), distance (real haversine against real coordinates
  // when both exist, "null" otherwise -- there are currently none in
  // production, checked directly before building this), current
  // assignment (whether this org already has a response_action on this
  // exact dimension), and freshness (the operational-status row's own
  // updatedAt, or null if it was never reported at all).
  //
  // Legal jurisdiction: jurisdictionEligible is true only when a real,
  // active organization_jurisdictional_presences row (Foundational
  // Remediation Phase 5) exists for the incident's own jurisdictionCode;
  // otherwise null ("unknown"), never false. Checked directly before
  // building this: that table has 0 rows in production, so this
  // correctly returns "unknown" for every organization today -- that is
  // the honest answer, not a bug. It is deliberately never used as a hard
  // exclusion: absence of a presence row means "no data recorded," not
  // "not authorized" -- a national body (e.g. Kenya Red Cross, National
  // Police Service) legitimately has no per-jurisdiction row at all.
  //
  // "A nearest facility is not automatically considered suitable" is
  // structurally true here, not just tested: the candidate set is built
  // from organizations holding the required capability FIRST -- an
  // incapable-but-closer organization is never even a candidate to rank.
  rankRespondersForDimension: protectedProcedure
    .input(z.object({ dimensionId: z.number().int(), radiusKm: z.number().positive().optional() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Serviceability ranking is temporarily unavailable" });

      const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, input.dimensionId)).limit(1);
      if (!dimension) throw new TRPCError({ code: "NOT_FOUND", message: "Incident dimension not found." });
      const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, dimension.subjectId)).limit(1);
      if (!subject) throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found." });
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, subject.incidentId);
      const [incident] = await db.select().from(incidents).where(eq(incidents.id, subject.incidentId)).limit(1);
      if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: "Incident not found." });

      const [dimensionType] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.id, dimension.dimensionTypeId)).limit(1);
      if (!dimensionType) throw new TRPCError({ code: "NOT_FOUND", message: "Dimension type not found." });

      const neededCapabilities = await db.select().from(capabilities).where(and(eq(capabilities.domainGroup, dimensionType.key), eq(capabilities.isActive, true)));
      if (neededCapabilities.length === 0) {
        return { dimensionTypeKey: dimensionType.key, expanded: false, candidates: [] };
      }
      const capabilityIds = neededCapabilities.map((c) => c.id);
      const capabilityByid = new Map(neededCapabilities.map((c) => [c.id, c.key]));

      const claims = await db
        .select({ organizationId: organizationCapabilities.organizationId, capabilityId: organizationCapabilities.capabilityId })
        .from(organizationCapabilities)
        .where(and(inArray(organizationCapabilities.capabilityId, capabilityIds), eq(organizationCapabilities.isActive, true)));
      if (claims.length === 0) {
        return { dimensionTypeKey: dimensionType.key, expanded: false, candidates: [] };
      }
      const orgIds: number[] = Array.from(new Set(claims.map((c) => c.organizationId)));

      const orgRows = await db.select().from(organizations).where(inArray(organizations.id, orgIds));
      const orgById = new Map<number, (typeof orgRows)[number]>(orgRows.map((o) => [o.id, o]));

      const statusRows = await db.select().from(organizationOperationalStatus).where(inArray(organizationOperationalStatus.organizationId, orgIds));
      const statusByOrgId = new Map<number, (typeof statusRows)[number]>(statusRows.map((s) => [s.organizationId, s]));

      const responseRows = await db.select().from(responseActions).where(eq(responseActions.dimensionId, input.dimensionId));
      const assignedOrgIds = new Set(responseRows.filter((r) => !TERMINAL_RESPONSE_STATUSES.includes(r.status as any)).map((r) => r.organizationId));

      // Real coordinates only -- resolved via the one existing bridge
      // (organizations -> business_profiles -> business_locations), never
      // synthesized. Almost always null today; that is the honest,
      // correct answer given the current data, not a bug.
      const orgLocation = new Map<number, { latitude: number; longitude: number }>();
      const profiles = await db.select().from(businessProfiles).where(inArray(businessProfiles.organizationId, orgIds));
      if (profiles.length) {
        const profileIds: number[] = profiles.map((p) => p.id);
        const locations = await db.select().from(businessLocations).where(inArray(businessLocations.businessProfileId, profileIds));
        const profileToOrg = new Map<number, number | null>(profiles.map((p) => [p.id, p.organizationId]));
        for (const loc of locations) {
          const orgId = profileToOrg.get(loc.businessProfileId);
          if (!orgId || orgLocation.has(orgId)) continue;
          if (loc.latitude == null || loc.longitude == null) continue;
          orgLocation.set(orgId, { latitude: Number(loc.latitude), longitude: Number(loc.longitude) });
        }
      }

      const incidentHasLocation = incident.latitude != null && incident.longitude != null;

      // jurisdictionEligible: true only with a real, active presence row
      // for the incident's own jurisdiction; null ("unknown") otherwise,
      // never a hard exclusion -- see the comment above this procedure.
      const eligibleOrgIds = new Set<number>();
      const [incidentJurisdiction] = await db.select().from(jurisdictions).where(eq(jurisdictions.isoCode, incident.jurisdictionCode)).limit(1);
      if (incidentJurisdiction) {
        const presences = await db
          .select({ organizationId: organizationJurisdictionalPresences.organizationId })
          .from(organizationJurisdictionalPresences)
          .where(and(
            inArray(organizationJurisdictionalPresences.organizationId, orgIds),
            eq(organizationJurisdictionalPresences.jurisdictionId, incidentJurisdiction.id),
            eq(organizationJurisdictionalPresences.registrationStatus, "active"),
          ));
        for (const p of presences) eligibleOrgIds.add(p.organizationId);
      }

      const candidates = claims.map((claim) => {
        const org = orgById.get(claim.organizationId);
        const status = statusByOrgId.get(claim.organizationId);
        const loc = orgLocation.get(claim.organizationId);
        const distanceKm = incidentHasLocation && loc
          ? Math.round(haversineKm(incident.latitude!, incident.longitude!, loc.latitude, loc.longitude) * 10) / 10
          : null;
        const operationalStatus = status?.status ?? "unknown";
        const capacityStatus = status?.capacityStatus ?? "unknown";
        const excluded = operationalStatus === "closed";

        return {
          organizationId: claim.organizationId,
          canonicalName: org?.canonicalName ?? null,
          capabilityId: claim.capabilityId,
          capabilityKey: capabilityByid.get(claim.capabilityId) ?? null,
          distanceKm,
          operationalStatus,
          capacityStatus,
          jurisdictionEligible: eligibleOrgIds.has(claim.organizationId) ? true : null,
          freshnessAt: status?.updatedAt ?? null,
          alreadyAssigned: assignedOrgIds.has(claim.organizationId),
          excluded,
          exclusionReason: excluded ? "reported closed" : null,
        };
      });

      const nonExcluded = candidates.filter((c) => !c.excluded);
      const inRadius = input.radiusKm ? nonExcluded.filter((c) => c.distanceKm !== null && c.distanceKm <= input.radiusKm!) : nonExcluded;
      // "Search expands when no capable local resource exists" -- a real
      // fallback, not just a documented intention: if a radius was given
      // and nothing capable falls inside it, the full capable set is
      // returned anyway, flagged, rather than returning nothing.
      const expanded = Boolean(input.radiusKm && inRadius.length === 0 && nonExcluded.length > 0);
      const ranked = expanded ? nonExcluded : inRadius;

      ranked.sort((a, b) => {
        if (a.distanceKm !== b.distanceKm) {
          if (a.distanceKm === null) return 1;
          if (b.distanceKm === null) return -1;
          return a.distanceKm - b.distanceKm;
        }
        if (a.jurisdictionEligible !== b.jurisdictionEligible) {
          return a.jurisdictionEligible ? -1 : b.jurisdictionEligible ? 1 : 0;
        }
        const capacityDiff = CAPACITY_RANK[a.capacityStatus]! - CAPACITY_RANK[b.capacityStatus]!;
        if (capacityDiff !== 0) return capacityDiff;
        return (a.canonicalName ?? "").localeCompare(b.canonicalName ?? "");
      });

      return {
        dimensionTypeKey: dimensionType.key,
        expanded,
        candidates: [...ranked, ...candidates.filter((c) => c.excluded)],
      };
    }),

  // ── Trust Intelligence (Emergency Architecture, this pass) ──────────────
  // response_actions and communications have already been timestamping
  // every real lifecycle event since 0037/0047 (assigned/dispatched/
  // on_scene/completed, queued/sent/delivered/acknowledged) -- this reads
  // that real event history for one organization and turns it into
  // RED/AMBER/GREEN signal, never a single blended score (per-dimension,
  // matching the architecture's own "an organization could have Dispatch
  // GREEN and Arrival RED simultaneously" requirement).
  //
  // Two deliberately different treatments, not an oversight:
  //  - RATE dimensions (completion/cancellation/decline, communication
  //    delivery, communication acknowledgment) get a real RED/AMBER/GREEN
  //    band -- a low completion rate or high cancellation rate is bad by
  //    any reasonable universal standard, no external benchmark needed.
  //  - LATENCY dimensions (dispatch/arrival/resolution/acknowledgment
  //    timing) return the real computed average in minutes but are
  //    deliberately left UNBANDED -- this system has no verified Kenyan
  //    emergency-response-time benchmark to compare against, and inventing
  //    one to produce a color would be exactly the "signals create facts"
  //    failure this whole Emergency Architecture sequence has avoided
  //    elsewhere (see rankRespondersForDimension's own distanceKm/
  //    jurisdictionEligible honesty above). The number itself is real and
  //    useful; the judgment about whether it's good is left to the viewer.
  //
  // sampleSize < TRUST_MIN_SAMPLE (10, matching shared/ops.ts's own
  // OpsStatisticalReliability "insufficient_data" cutoff) forces every
  // rate dimension to "insufficient_data" regardless of what the raw
  // numbers say -- a 100% completion rate from 2 responses is not a real
  // trust signal. Given incidents/response_actions/communications each
  // have 0 rows in production as of this migration, every real
  // organization today honestly returns "insufficient_data" throughout --
  // that is the correct answer, not a bug, and will start reflecting real
  // data the moment real response_actions/communications rows exist.
  getOrganizationTrustProfile: protectedProcedure
    .input(z.object({ organizationId: z.number().int() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Trust intelligence is temporarily unavailable" });

      const TRUST_MIN_SAMPLE = 10;
      const [org] = await db.select().from(organizations).where(eq(organizations.id, input.organizationId)).limit(1);
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organization not found." });

      const responses = await db.select().from(responseActions).where(eq(responseActions.organizationId, input.organizationId));
      const comms = await db.select().from(communications).where(eq(communications.recipientOrganizationId, input.organizationId));

      const minutesBetween = (a: Date | null, b: Date | null): number | null =>
        a && b ? Math.round(((b.getTime() - a.getTime()) / 60000) * 10) / 10 : null;
      const avg = (values: number[]): number | null =>
        values.length ? Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10) / 10 : null;

      const bandForRate = (ratePct: number | null, sampleSize: number, goodAt: number, okAt: number): "green" | "amber" | "red" | "insufficient_data" => {
        if (sampleSize < TRUST_MIN_SAMPLE || ratePct === null) return "insufficient_data";
        if (ratePct >= goodAt) return "green";
        if (ratePct >= okAt) return "amber";
        return "red";
      };

      // Reliability (completion vs cancellation/decline) -- only terminal
      // response_actions count toward the rate, matching TERMINAL_RESPONSE_STATUSES.
      const terminal = responses.filter((r) => TERMINAL_RESPONSE_STATUSES.includes(r.status as any));
      const completed = terminal.filter((r) => r.status === "completed").length;
      const completionRatePct = terminal.length ? Math.round((completed / terminal.length) * 1000) / 10 : null;
      const cancelledOrDeclined = terminal.filter((r) => r.status === "cancelled" || r.status === "declined").length;
      const cancellationRatePct = terminal.length ? Math.round((cancelledOrDeclined / terminal.length) * 1000) / 10 : null;

      // Dispatch reliability: was every ASSIGNED response ever actually
      // dispatched (not stuck/abandoned at "assigned")?
      const dispatchEligible = responses.filter((r) => r.assignedAt);
      const dispatchedCount = dispatchEligible.filter((r) => r.dispatchedAt).length;
      const dispatchRatePct = dispatchEligible.length ? Math.round((dispatchedCount / dispatchEligible.length) * 1000) / 10 : null;

      // Communication delivery/acknowledgment -- real provider-confirmed
      // states only (never inferred from "queued"/"sent" alone, matching
      // communications' own structural honesty: nothing here auto-advances
      // a row past queued).
      const commsSent = comms.filter((c) => c.sentAt);
      const commsDelivered = commsSent.filter((c) => c.deliveredAt).length;
      const deliveryRatePct = commsSent.length ? Math.round((commsDelivered / commsSent.length) * 1000) / 10 : null;
      const commsDeliveredRows = comms.filter((c) => c.deliveredAt);
      const commsAcknowledged = commsDeliveredRows.filter((c) => c.acknowledgedAt).length;
      const acknowledgmentRatePct = commsDeliveredRows.length ? Math.round((commsAcknowledged / commsDeliveredRows.length) * 1000) / 10 : null;

      const sampleSize = { responseActions: responses.length, communications: comms.length };
      const combinedSampleSize = sampleSize.responseActions + sampleSize.communications;
      const statisticalReliability: OpsStatisticalReliability =
        combinedSampleSize < 10 ? "insufficient_data" :
        combinedSampleSize < 50 ? "low" :
        combinedSampleSize < 200 ? "moderate" :
        combinedSampleSize < 1000 ? "high" : "very_high";

      return {
        organizationId: org.id,
        canonicalName: org.canonicalName,
        sampleSize,
        statisticalReliability,
        dimensions: {
          reliability: {
            band: bandForRate(completionRatePct, terminal.length, 90, 70),
            completionRatePct, cancellationRatePct, sampleSize: terminal.length,
          },
          dispatch: {
            band: bandForRate(dispatchRatePct, dispatchEligible.length, 95, 80),
            dispatchRatePct, sampleSize: dispatchEligible.length,
            avgDispatchLatencyMinutes: avg(responses.map((r) => minutesBetween(r.assignedAt, r.dispatchedAt)).filter((v): v is number => v !== null)),
          },
          arrival: {
            band: "unbanded" as const, // no verified response-time benchmark -- see header comment
            avgArrivalLatencyMinutes: avg(responses.map((r) => minutesBetween(r.dispatchedAt, r.onSceneAt)).filter((v): v is number => v !== null)),
            sampleSize: responses.filter((r) => r.dispatchedAt && r.onSceneAt).length,
          },
          resolution: {
            band: "unbanded" as const,
            avgResolutionLatencyMinutes: avg(responses.map((r) => minutesBetween(r.onSceneAt, r.completedAt)).filter((v): v is number => v !== null)),
            sampleSize: responses.filter((r) => r.onSceneAt && r.completedAt).length,
          },
          communicationDelivery: {
            band: bandForRate(deliveryRatePct, commsSent.length, 90, 70),
            deliveryRatePct, sampleSize: commsSent.length,
          },
          communicationAcknowledgment: {
            band: bandForRate(acknowledgmentRatePct, commsDeliveredRows.length, 80, 50),
            acknowledgmentRatePct, sampleSize: commsDeliveredRows.length,
            avgAcknowledgmentLatencyMinutes: avg(comms.map((c) => minutesBetween(c.deliveredAt, c.acknowledgedAt)).filter((v): v is number => v !== null)),
          },
        },
        computedAt: new Date(),
      };
    }),

  // ── Institutional Reporting & Reference Layer (migration 0052) ──────────
  // See drizzle/migrations/0052_institutional_reporting.sql's own header
  // for the sourced Kenyan-OB investigation this is built against. Nothing
  // below knows what an "OB" is beyond the eligibility matrix's own
  // documented rationale strings -- the actual submission/reference logic
  // lives entirely behind the InstitutionalReportingAdapter interface
  // (server/institutionalReporting/), swappable for a real NPS adapter
  // without touching any of this router's Incident/Subject/Dimension code.

  // Public: pure lookup against a static, sourced matrix -- no incident
  // context needed, safe to call before an incident even exists (e.g. to
  // preview whether a category the citizen is about to pick would
  // normally suggest police reporting).
  getPoliceReportGuidance: publicProcedure
    .input(z.object({ scenarioKey: z.string() }))
    .query(({ input }) => getPoliceReportGuidance(input.scenarioKey)),

  // Builds the structured report package from HAKI's own already-captured
  // data (Section 13: never re-ask the citizen's story) and creates a
  // 'draft' institutional_reports row. Does NOT submit to the adapter --
  // that is a separate, explicit step (submitInstitutionalReport), so a
  // human can review before anything leaves HAKI, and so Section 6's
  // "OB may not exist at incident creation" requirement is structural, not
  // just a UI choice: nothing calls this automatically from reportIncident.
  createInstitutionalReport: protectedProcedure
    .input(z.object({
      dimensionId: z.number().int(),
      institutionType: z.enum(["police", "hospital", "child_protection", "gbv_referral", "fire_rescue", "disaster_authority", "ambulance", "county_government"]),
      reporterRelationship: z.string().optional(),
      reporterContact: z.string().optional(),
      affectedPersonDescription: z.string().optional(),
      propertyInvolved: z.string().optional(),
      injurySustained: z.boolean().optional(),
      immediateDangerReported: z.boolean().optional(),
      requestedExplicitly: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Institutional reporting is temporarily unavailable" });

      const incidentId = await resolveIncidentIdForDimension(db, input.dimensionId);
      await assertCanManageIncident(db, ctx.user.id, ctx.user.role, incidentId);

      const [incident] = await db.select().from(incidents).where(eq(incidents.id, incidentId)).limit(1);
      if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: "Incident not found." });
      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.id, incident.scenarioId)).limit(1);
      if (!scenario) throw new TRPCError({ code: "NOT_FOUND", message: "Scenario not found." });
      const [dimension] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, input.dimensionId)).limit(1);
      if (!dimension) throw new TRPCError({ code: "NOT_FOUND", message: "Incident dimension not found." });
      const [subject] = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, dimension.subjectId)).limit(1);
      if (!subject) throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found." });

      // Only police routing is implemented (the only real adapter built so
      // far) -- other institution types get an honest null routing rather
      // than a guessed one.
      const routing = input.institutionType === "police"
        ? routeToSimulatedStation(incident.locationDescription)
        : { targetInstitutionName: null, targetJurisdiction: null, routingReason: "No routing logic implemented yet for this institution type.", routingConfidence: "unknown" as const };

      const eligibility = getPoliceReportGuidance(scenario.key);
      const eligibilityStatus = input.requestedExplicitly
        ? "requested"
        : (eligibility.recommendation === "recommended" ? "recommended" : "not_required");

      const reportPackage: StructuredReportPackage = {
        incidentId: incident.id,
        dimensionId: dimension.id,
        scenarioKey: scenario.key,
        reporterUserId: ctx.user.id,
        reporterRelationship: input.reporterRelationship,
        reporterContact: input.reporterContact,
        incidentLocationDescription: incident.locationDescription,
        incidentLatitude: incident.latitude,
        incidentLongitude: incident.longitude,
        occurredAt: incident.occurredAt.toISOString(),
        reportedAt: new Date().toISOString(),
        natureOfOccurrence: incident.description || scenario.label,
        affectedPersonDescription: input.affectedPersonDescription ?? subject.displayLabel ?? null,
        isMinor: subject.isMinor,
        propertyInvolved: input.propertyInvolved,
        injurySustained: input.injurySustained,
        immediateDangerReported: input.immediateDangerReported,
        targetJurisdiction: routing.targetJurisdiction,
        targetInstitutionName: routing.targetInstitutionName,
      };

      const adapter = (() => {
        try {
          return getInstitutionalReportingAdapter(input.institutionType as InstitutionType);
        } catch {
          return null;
        }
      })();

      const [report] = await db.insert(institutionalReports).values({
        dimensionId: input.dimensionId,
        institutionType: input.institutionType,
        targetInstitutionName: routing.targetInstitutionName,
        targetJurisdiction: routing.targetJurisdiction,
        routingReason: routing.routingReason,
        routingConfidence: routing.routingConfidence,
        eligibilityStatus,
        status: "draft",
        reportPackage: reportPackage as any,
        adapterName: adapter?.adapterName ?? "NONE_AVAILABLE",
        submittedByUserId: ctx.user.id,
      } as any).returning();

      return report;
    }),

  // Explicit, separate submission step (Section 6/8). Idempotency-guarded:
  // a retried call with the same idempotencyKey against a report that
  // already has one recorded returns the existing row rather than
  // resubmitting -- Section 15 Scenario 1 ("same person retries the same
  // HAKI police submission" -> one institutional report / one registration).
  submitInstitutionalReport: protectedProcedure
    .input(z.object({ institutionalReportId: z.number().int(), idempotencyKey: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Institutional reporting is temporarily unavailable" });

      const [report] = await db.select().from(institutionalReports).where(eq(institutionalReports.id, input.institutionalReportId)).limit(1);
      if (!report) throw new TRPCError({ code: "NOT_FOUND", message: "Institutional report not found." });
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, report.dimensionId);

      // Idempotency: a real duplicate retry with the SAME key -- on THIS
      // exact report, or on a sibling report in the same dimension created
      // by a second, independent retry race -- returns the already-
      // submitted report instead of resubmitting or erroring, checked
      // BEFORE the status guard below so a same-key retry against an
      // already-registered report succeeds rather than being rejected as
      // "already submitted" (Section 15 Scenario 1). Backstopped by
      // institutional_reports_idempotency_unique (migration 0052) at the
      // database layer.
      if (report.idempotencyKey === input.idempotencyKey) {
        return report;
      }
      const [existingByKey] = await db.select().from(institutionalReports)
        .where(and(eq(institutionalReports.dimensionId, report.dimensionId), eq(institutionalReports.idempotencyKey, input.idempotencyKey)))
        .limit(1);
      if (existingByKey && existingByKey.id !== report.id) {
        return existingByKey;
      }

      if (!(["draft", "offline_pending", "transferred"] as string[]).includes(report.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `This report is already ${report.status} and cannot be submitted again this way.` });
      }

      const adapter = getInstitutionalReportingAdapter(report.institutionType as InstitutionType);
      const submission = await adapter.submitReport(report.reportPackage as unknown as StructuredReportPackage, input.idempotencyKey);

      if (!submission.accepted) {
        const [rejected] = await db.update(institutionalReports)
          .set({ status: "rejected", rejectionReason: submission.rejectionReason, idempotencyKey: input.idempotencyKey, updatedAt: new Date() })
          .where(eq(institutionalReports.id, report.id))
          .returning();
        return rejected;
      }

      const registration = await adapter.getRegistrationStatus(submission.externalSubmissionId);

      const [updated] = await db.update(institutionalReports)
        .set({
          status: registration.status,
          idempotencyKey: input.idempotencyKey,
          submittedAt: new Date(),
          acknowledgedAt: registration.acknowledgedAt ? new Date(registration.acknowledgedAt) : null,
          updatedAt: new Date(),
        })
        .where(eq(institutionalReports.id, report.id))
        .returning();

      if (registration.reference) {
        await db.insert(externalReferences).values({
          institutionalReportId: report.id,
          authority: registration.reference.authority,
          referenceType: registration.reference.referenceType,
          referenceValue: registration.reference.referenceValue,
          isOfficial: registration.reference.isOfficial,
          environment: registration.reference.environment,
          issuedAt: new Date(registration.reference.issuedAt),
          provenance: registration.reference.provenance,
        } as any);
      }

      return updated;
    }),

  // Mirrors retryCommunication's own established pattern (migration 0047)
  // exactly: only a genuinely 'rejected' report can be retried, capped at 3
  // attempts, a fresh idempotency key so the retry is a real new attempt
  // rather than silently replaying the same rejected one.
  retryInstitutionalReport: protectedProcedure
    .input(z.object({ institutionalReportId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Institutional reporting is temporarily unavailable" });

      const [report] = await db.select().from(institutionalReports).where(eq(institutionalReports.id, input.institutionalReportId)).limit(1);
      if (!report) throw new TRPCError({ code: "NOT_FOUND", message: "Institutional report not found." });
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, report.dimensionId);

      if (report.status !== "rejected") throw new TRPCError({ code: "BAD_REQUEST", message: "Only a rejected report can be retried." });
      if (report.retryCount >= 3) throw new TRPCError({ code: "BAD_REQUEST", message: "This report has already reached its retry limit." });

      const [updated] = await db.update(institutionalReports)
        .set({ status: "draft", retryCount: report.retryCount + 1, rejectionReason: null, updatedAt: new Date() })
        .where(eq(institutionalReports.id, report.id))
        .returning();

      return updated;
    }),

  // Admin-only, deliberately (mirrors authorizeEscalation's "kept strict"
  // reasoning): Section 15 Scenario 4 -- a report sent to the wrong station
  // is corrected in place, never by creating a second unrelated report.
  transferInstitutionalReport: adminProcedure
    .input(z.object({
      institutionalReportId: z.number().int(),
      newTargetInstitutionName: z.string().min(1),
      newTargetJurisdiction: z.string().optional(),
      transferReason: z.string().min(1),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Institutional reporting is temporarily unavailable" });

      const [report] = await db.select().from(institutionalReports).where(eq(institutionalReports.id, input.institutionalReportId)).limit(1);
      if (!report) throw new TRPCError({ code: "NOT_FOUND", message: "Institutional report not found." });

      const [updated] = await db.update(institutionalReports)
        .set({
          targetInstitutionName: input.newTargetInstitutionName,
          targetJurisdiction: input.newTargetJurisdiction ?? report.targetJurisdiction,
          routingReason: `Transferred: ${input.transferReason} (was: ${report.targetInstitutionName ?? "unknown"})`,
          routingConfidence: "confirmed",
          status: "transferred",
          updatedAt: new Date(),
        })
        .where(eq(institutionalReports.id, report.id))
        .returning();

      return updated;
    }),

  // Dimension-scoped read (Section 21): a medical responder assigned only
  // to a different dimension of the same incident gets FORBIDDEN here, the
  // same differential-visibility principle getIncident already enforces
  // per-dimension for privacyClassification, applied to institutional
  // reports specifically.
  listInstitutionalReportsForDimension: protectedProcedure
    .input(z.object({ dimensionId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, input.dimensionId);

      const reports = await db.select().from(institutionalReports).where(eq(institutionalReports.dimensionId, input.dimensionId)).orderBy(desc(institutionalReports.createdAt));
      const reportIds = reports.map((r) => r.id);
      const references = reportIds.length
        ? await db.select().from(externalReferences).where(inArray(externalReferences.institutionalReportId, reportIds))
        : [];

      return reports.map((r) => ({
        ...r,
        references: references.filter((ref) => ref.institutionalReportId === r.id),
      }));
    }),

  adminListInstitutionalReports: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const reports = await db.select().from(institutionalReports).orderBy(desc(institutionalReports.createdAt));
    const reportIds = reports.map((r) => r.id);
    const references = reportIds.length
      ? await db.select().from(externalReferences).where(inArray(externalReferences.institutionalReportId, reportIds))
      : [];
    return reports.map((r) => ({
      ...r,
      references: references.filter((ref) => ref.institutionalReportId === r.id),
    }));
  }),

  // ── Pathway / Protocol / Checklist / Question layer (migration 0055) ────
  // See EMERGENCY_ARCHITECTURE_DESIGN_GATE.md for the design reasoning.
  // Config-content reads are public (matches listScenarios/listDimensionTypes'
  // own existing pattern) -- this content can be shown to citizens without
  // needing new endpoints once the frontend is wired to it.

  listPathways: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(pathways).where(eq(pathways.isActive, true));
  }),

  listPathwayStages: publicProcedure
    .input(z.object({ pathwayId: z.number().int() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(pathwayStages).where(eq(pathwayStages.pathwayId, input.pathwayId)).orderBy(pathwayStages.sequenceOrder);
    }),

  listProtocols: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(protocols).where(eq(protocols.isActive, true));
  }),

  getProtocol: publicProcedure
    .input(z.object({ key: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [protocol] = await db.select().from(protocols).where(eq(protocols.key, input.key)).limit(1);
      return protocol ?? null;
    }),

  listChecklists: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select().from(checklists).where(eq(checklists.isActive, true));
    const rowIds = rows.map((c) => c.id);
    const items = rowIds.length
      ? await db.select().from(checklistItems).where(inArray(checklistItems.checklistId, rowIds)).orderBy(checklistItems.sequenceOrder)
      : [];
    return rows.map((c) => ({ ...c, items: items.filter((i) => i.checklistId === c.id) }));
  }),

  getChecklist: publicProcedure
    .input(z.object({ key: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [checklist] = await db.select().from(checklists).where(eq(checklists.key, input.key)).limit(1);
      if (!checklist) return null;
      const items = await db.select().from(checklistItems).where(eq(checklistItems.checklistId, checklist.id)).orderBy(checklistItems.sequenceOrder);
      return { ...checklist, items };
    }),

  listQuestions: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(questions).where(eq(questions.isActive, true));
  }),

  // Config-side preview -- what pathways WOULD compose for a scenario, with
  // no incident/dimension required. Lets the pre-report Emergency.tsx page
  // show real protocol/checklist content sourced from the same engine
  // reportIncident actually activates, instead of a second, disconnected
  // copy of that content. "optional" bindings are excluded (never shown as
  // if automatic); "conditional" bindings are included but labeled, since
  // there's no real subject yet to evaluate isMinor/severity against.
  previewPathwaysForScenario: publicProcedure
    .input(z.object({ scenarioKey: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, input.scenarioKey)).limit(1);
      if (!scenario) return [];

      const bindings = await db.select().from(pathwayBindings).where(
        and(eq(pathwayBindings.dimensionTypeId, scenario.dimensionTypeId), eq(pathwayBindings.isActive, true)),
      );
      const relevant = bindings
        .filter((b) => b.scenarioId === null || b.scenarioId === scenario.id)
        .filter((b) => b.activationType !== "optional");
      if (relevant.length === 0) return [];

      const pathwayIds = relevant.map((b) => b.pathwayId);
      const pathwayRows = await db.select().from(pathways).where(inArray(pathways.id, pathwayIds));
      const pathwayById = new Map(pathwayRows.map((p) => [p.id, p]));

      const stageRows = await db.select().from(pathwayStages).where(inArray(pathwayStages.pathwayId, pathwayIds)).orderBy(pathwayStages.sequenceOrder);
      const protocolIds = stageRows.map((s) => s.protocolId).filter((id): id is number => id !== null);
      const checklistIds = stageRows.map((s) => s.checklistId).filter((id): id is number => id !== null);
      const questionIds = stageRows.map((s) => s.questionId).filter((id): id is number => id !== null);

      const [protocolRows, checklistRows, checklistItemRows, questionRows] = await Promise.all([
        protocolIds.length ? db.select().from(protocols).where(inArray(protocols.id, protocolIds)) : Promise.resolve([]),
        checklistIds.length ? db.select().from(checklists).where(inArray(checklists.id, checklistIds)) : Promise.resolve([]),
        checklistIds.length ? db.select().from(checklistItems).where(inArray(checklistItems.checklistId, checklistIds)).orderBy(checklistItems.sequenceOrder) : Promise.resolve([]),
        questionIds.length ? db.select().from(questions).where(inArray(questions.id, questionIds)) : Promise.resolve([]),
      ]);
      const protocolById = new Map(protocolRows.map((p) => [p.id, p]));
      const checklistById = new Map(checklistRows.map((c) => [c.id, { ...c, items: checklistItemRows.filter((i) => i.checklistId === c.id) }]));
      const questionById = new Map(questionRows.map((q) => [q.id, q]));

      return relevant.map((binding) => ({
        activationType: binding.activationType,
        pathway: pathwayById.get(binding.pathwayId) ?? null,
        stages: stageRows
          .filter((s) => s.pathwayId === binding.pathwayId)
          .map((s) => ({
            key: s.key,
            label: s.label,
            description: s.description,
            requiresResponderAction: s.requiresResponderAction,
            protocol: s.protocolId ? protocolById.get(s.protocolId) ?? null : null,
            checklist: s.checklistId ? checklistById.get(s.checklistId) ?? null : null,
            question: s.questionId ? questionById.get(s.questionId) ?? null : null,
          })),
      }));
    }),

  // Pre-report facility/responder preview -- the Facilities tab's real-data
  // replacement for the hardcoded hospital lists this fixes. Deliberately
  // mirrors previewPathwaysForScenario immediately above (public,
  // scenarioKey-only, no incident/dimension required) rather than
  // rankRespondersForDimension below: that procedure is protectedProcedure
  // and gated by assertCanManageIncident on a real owned incident, both
  // structurally impossible before a citizen has reported anything. Its
  // actual matching logic only ever needs dimensionType.key -- never a
  // persisted dimension row -- so this reimplements just that core match
  // (capabilities.domainGroup = dimensionType.key -> organizationCapabilities
  // -> organizations/businessProfiles), without distance/jurisdiction/
  // operational-status, which all require a real incident's location and
  // which rankRespondersForDimension already owns post-report. No fake
  // "status: available" or invented distance -- an honestly empty array
  // when no real organization holds the needed capability, which is the
  // correct answer for most scenarios today given the 8-organization
  // capability pilot (server/seeds/emergencyCapabilityPilot.ts).
  previewRespondersForScenario: publicProcedure
    .input(z.object({ scenarioKey: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, input.scenarioKey)).limit(1);
      if (!scenario) return [];

      const [dimensionType] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.id, scenario.dimensionTypeId)).limit(1);
      if (!dimensionType) return [];

      const neededCapabilities = await db.select().from(capabilities).where(and(eq(capabilities.domainGroup, dimensionType.key), eq(capabilities.isActive, true)));
      if (neededCapabilities.length === 0) return [];
      const capabilityIds = neededCapabilities.map((c) => c.id);
      const capabilityByid = new Map(neededCapabilities.map((c) => [c.id, c.key]));

      const claims = await db
        .select({ organizationId: organizationCapabilities.organizationId, capabilityId: organizationCapabilities.capabilityId, verificationStatus: organizationCapabilities.verificationStatus })
        .from(organizationCapabilities)
        .where(and(inArray(organizationCapabilities.capabilityId, capabilityIds), eq(organizationCapabilities.isActive, true)));
      if (claims.length === 0) return [];
      const orgIds: number[] = Array.from(new Set(claims.map((c) => c.organizationId)));

      const orgRows = await db.select().from(organizations).where(inArray(organizations.id, orgIds));
      const orgById = new Map<number, (typeof orgRows)[number]>(orgRows.map((o) => [o.id, o]));

      // Real contact info only, never invented when absent -- same
      // businessProfiles bridge rankRespondersForDimension uses for location.
      const profiles = await db.select().from(businessProfiles).where(inArray(businessProfiles.organizationId, orgIds));
      const profileByOrgId = new Map<number | null, (typeof profiles)[number]>(profiles.map((p) => [p.organizationId, p]));

      return claims.map((claim) => {
        const org = orgById.get(claim.organizationId);
        const profile = profileByOrgId.get(claim.organizationId);
        return {
          organizationId: claim.organizationId,
          canonicalName: org?.canonicalName ?? null,
          capabilityKey: capabilityByid.get(claim.capabilityId) ?? null,
          verificationStatus: claim.verificationStatus,
          contactPhone: profile?.contactPhone ?? null,
          contactEmail: profile?.contactEmail ?? null,
          profileSlug: profile?.slug ?? null,
        };
      });
    }),

  // Dimension-scoped runtime read -- reuses the exact authorization boundary
  // institutional reports already established (assertCanAccessDimension),
  // not a new access-control mechanism.
  listPathwaysForDimension: protectedProcedure
    .input(z.object({ dimensionId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, input.dimensionId);

      const instances = await db.select().from(pathwayInstances).where(eq(pathwayInstances.dimensionId, input.dimensionId));
      const instanceIds = instances.map((pi) => pi.id);
      const stages = instanceIds.length
        ? await db.select().from(stageInstances).where(inArray(stageInstances.pathwayInstanceId, instanceIds))
        : [];
      const pathwayIds: number[] = Array.from(new Set<number>(instances.map((pi: any) => pi.pathwayId as number)));
      const pathwayRows = pathwayIds.length
        ? await db.select().from(pathways).where(inArray(pathways.id, pathwayIds))
        : [];
      const pathwayByI = new Map(pathwayRows.map((p) => [p.id, p]));

      // stage_instances only records runtime state (status/timestamps) --
      // the client also needs the stage DEFINITION (label, protocol/
      // checklist/question references, requiresResponderAction) to render
      // anything meaningful, so it's merged in here rather than making the
      // frontend issue a second round-trip per pathway.
      const stageDefIds: number[] = Array.from(new Set<number>(stages.map((s: any) => s.stageId as number)));
      const stageDefs = stageDefIds.length
        ? await db.select().from(pathwayStages).where(inArray(pathwayStages.id, stageDefIds))
        : [];
      const stageDefById = new Map(stageDefs.map((s) => [s.id, s]));

      return instances.map((instance) => ({
        ...instance,
        pathway: pathwayByI.get(instance.pathwayId) ?? null,
        stages: stages
          .filter((s) => s.pathwayInstanceId === instance.id)
          .map((s) => ({ ...s, stage: stageDefById.get(s.stageId) ?? null })),
      }));
    }),

  // Explicit human action for an "optional" binding -- optional pathways
  // never auto-instantiate (matches the "recommended is never automatic"
  // discipline already established for police-report eligibility).
  activateOptionalPathway: protectedProcedure
    .input(z.object({ dimensionId: z.number().int(), pathwayId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Pathway activation is temporarily unavailable" });
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, input.dimensionId);

      const [existing] = await db.select().from(pathwayInstances)
        .where(and(eq(pathwayInstances.dimensionId, input.dimensionId), eq(pathwayInstances.pathwayId, input.pathwayId)))
        .limit(1);
      if (existing) return existing;

      const [pathway] = await db.select().from(pathways).where(eq(pathways.id, input.pathwayId)).limit(1);
      if (!pathway) throw new TRPCError({ code: "NOT_FOUND", message: "Pathway not found." });

      const firstStage = (await db.select().from(pathwayStages)
        .where(eq(pathwayStages.pathwayId, input.pathwayId))
        .orderBy(pathwayStages.sequenceOrder))[0];

      const [instance] = await db.insert(pathwayInstances).values({
        dimensionId: input.dimensionId,
        pathwayId: input.pathwayId,
        status: "active",
        currentStageId: firstStage?.id ?? null,
      } as any).returning();

      if (firstStage) {
        await db.insert(stageInstances).values({
          pathwayInstanceId: instance.id,
          stageId: firstStage.id,
          status: "active",
          startedAt: new Date(),
        } as any);
      }

      return instance;
    }),

  // Records an answer, then re-runs pathway activation for the same
  // dimension -- this is what lets a conditional binding (e.g.
  // child_protection's isMinor=true) activate later, not just at intake.
  answerQuestion: protectedProcedure
    .input(z.object({ dimensionId: z.number().int(), questionKey: z.string(), answerValue: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Pathway activation is temporarily unavailable" });
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, input.dimensionId);

      const [question] = await db.select().from(questions).where(eq(questions.key, input.questionKey)).limit(1);
      if (!question) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown question." });

      const [answer] = await db.insert(questionAnswers).values({
        dimensionId: input.dimensionId,
        questionId: question.id,
        answeredByUserId: ctx.user.id,
        answerValue: input.answerValue,
      } as any).returning();

      await activatePathwaysForDimension(db, input.dimensionId);

      return answer;
    }),

  // Advances a stage_instance and, if the underlying stage graph names a
  // next stage, starts it -- otherwise closes the pathway_instance. This is
  // the per-pathway-instance cursor Section 22 requires: each pathway
  // instance tracks its own stage, never one global step for the incident.
  advanceStage: protectedProcedure
    .input(z.object({
      stageInstanceId: z.number().int(),
      status: z.enum(["completed", "skipped", "blocked", "failed"]),
      blockedReason: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Pathway activation is temporarily unavailable" });

      const [stageInstance] = await db.select().from(stageInstances).where(eq(stageInstances.id, input.stageInstanceId)).limit(1);
      if (!stageInstance) throw new TRPCError({ code: "NOT_FOUND", message: "Stage instance not found." });
      const [pathwayInstance] = await db.select().from(pathwayInstances).where(eq(pathwayInstances.id, stageInstance.pathwayInstanceId)).limit(1);
      if (!pathwayInstance) throw new TRPCError({ code: "NOT_FOUND", message: "Pathway instance not found." });
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, pathwayInstance.dimensionId);

      const [updatedStage] = await db.update(stageInstances)
        .set({
          status: input.status,
          completedAt: input.status === "completed" || input.status === "skipped" ? new Date() : null,
          blockedReason: input.blockedReason ?? null,
          updatedAt: new Date(),
        })
        .where(eq(stageInstances.id, input.stageInstanceId))
        .returning();

      if (input.status === "blocked" || input.status === "failed") {
        await db.update(pathwayInstances).set({ status: input.status === "failed" ? "failed" : "blocked", updatedAt: new Date() }).where(eq(pathwayInstances.id, pathwayInstance.id));
        return updatedStage;
      }

      const [stage] = await db.select().from(pathwayStages).where(eq(pathwayStages.id, stageInstance.stageId)).limit(1);
      const nextStageIds = (stage?.nextStageIds as number[] | null) ?? [];

      if (nextStageIds.length === 0) {
        await db.update(pathwayInstances).set({ status: "completed", completedAt: new Date(), updatedAt: new Date() }).where(eq(pathwayInstances.id, pathwayInstance.id));
        return updatedStage;
      }

      const nextStageId = nextStageIds[0];
      const [nextStage] = await db.insert(stageInstances).values({
        pathwayInstanceId: pathwayInstance.id,
        stageId: nextStageId,
        status: "active",
        startedAt: new Date(),
      } as any).returning();
      await db.update(pathwayInstances).set({ currentStageId: nextStageId, updatedAt: new Date() }).where(eq(pathwayInstances.id, pathwayInstance.id));

      return nextStage;
    }),

  executeChecklist: protectedProcedure
    .input(z.object({
      stageInstanceId: z.number().int(),
      checklistId: z.number().int(),
      itemCompletions: z.record(z.string(), z.any()),
      status: z.enum(["in_progress", "completed"]).default("in_progress"),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Checklist execution is temporarily unavailable" });

      const [stageInstance] = await db.select().from(stageInstances).where(eq(stageInstances.id, input.stageInstanceId)).limit(1);
      if (!stageInstance) throw new TRPCError({ code: "NOT_FOUND", message: "Stage instance not found." });
      const [pathwayInstance] = await db.select().from(pathwayInstances).where(eq(pathwayInstances.id, stageInstance.pathwayInstanceId)).limit(1);
      if (!pathwayInstance) throw new TRPCError({ code: "NOT_FOUND", message: "Pathway instance not found." });
      await assertCanAccessDimension(db, ctx.user.id, ctx.user.role, pathwayInstance.dimensionId);

      const [existing] = await db.select().from(checklistExecutions).where(eq(checklistExecutions.stageInstanceId, input.stageInstanceId)).limit(1);
      if (existing) {
        const [updated] = await db.update(checklistExecutions)
          .set({ itemCompletions: input.itemCompletions, status: input.status, completedAt: input.status === "completed" ? new Date() : null, updatedAt: new Date() })
          .where(eq(checklistExecutions.id, existing.id))
          .returning();
        return updated;
      }

      const [created] = await db.insert(checklistExecutions).values({
        stageInstanceId: input.stageInstanceId,
        checklistId: input.checklistId,
        itemCompletions: input.itemCompletions,
        status: input.status,
        completedAt: input.status === "completed" ? new Date() : null,
      } as any).returning();
      return created;
    }),
});
