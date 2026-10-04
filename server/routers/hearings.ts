/**
 * CIPE Six-Domain Architecture: HEARING router (migration 0082, final
 * domain). A scheduling and record-of-proceedings problem, not an
 * aggregation problem: registerForHearing assigns a limited oral-
 * submission slot (or waitlists once maxOralSubmissionSlots is reached --
 * unique to this domain among all six), and publishHearingMinutes
 * produces a minutes/transcript document, never a percentage.
 */
import { z } from "zod";
import { and, desc, eq, ne } from "drizzle-orm";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import {
  civicHearings,
  civicHearingRegistrations,
  civicHearingMinutes,
  civicHearingCorrections,
  civicHearingAuditEvents,
  organizations,
} from "../../drizzle/schema";
import { requireOrgAccess } from "../_core/orgAccess";
import { upsertEngagementIndex } from "./polls";
import { publishCivicNotification } from "../_core/civicNotifications";

export const hearingsRouter = router({
  listHearings: publicProcedure
    .input(z.object({ jurisdiction: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [ne(civicHearings.status, "cancelled"), ne(civicHearings.status, "archived")];
      if (input?.jurisdiction) conditions.push(eq(civicHearings.jurisdiction, input.jurisdiction));
      return db.select().from(civicHearings).where(and(...conditions)).orderBy(civicHearings.scheduledStart);
    }),

  getHearingBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.slug, input.slug)).limit(1);
      if (!hearing) throw new TRPCError({ code: "NOT_FOUND" });
      let minutes: typeof civicHearingMinutes.$inferSelect | null = null;
      if (hearing.status === "minutes_published") {
        const [m] = await db.select().from(civicHearingMinutes).where(eq(civicHearingMinutes.hearingId, hearing.id)).orderBy(desc(civicHearingMinutes.publishedAt)).limit(1);
        minutes = m ?? null;
      }
      return { hearing, minutes };
    }),

  listMyOrganizationHearings: protectedProcedure
    .input(z.object({ organizationId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await requireOrgAccess(db, ctx.user.id, input.organizationId, "viewer");
      return db.select().from(civicHearings).where(eq(civicHearings.organizationId, input.organizationId)).orderBy(desc(civicHearings.createdAt));
    }),

  createHearing: protectedProcedure
    .input(z.object({
      organizationId: z.number(),
      title: z.string().trim().min(5).max(512),
      scheduledStart: z.coerce.date(),
      scheduledEnd: z.coerce.date().optional(),
      venueName: z.string().trim().optional(),
      venueAddress: z.string().trim().optional(),
      isVirtual: z.boolean().default(false),
      virtualLink: z.string().trim().optional(),
      registrationOpensAt: z.coerce.date().optional(),
      registrationClosesAt: z.coerce.date().optional(),
      maxOralSubmissionSlots: z.number().int().min(1),
      agendaText: z.string().trim().optional(),
      relatedMandateUrl: z.string().trim().optional(),
      jurisdiction: z.string().trim().optional(),
      county: z.string().trim().optional(),
      isDemo: z.boolean().default(false),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await requireOrgAccess(db, ctx.user.id, input.organizationId, "editor");
      // Governance fix (same as polls.ts createPoll / surveys.ts
      // createSurvey): requireOrgAccess only checks membership/role, never
      // organization credibility. The client's own "Publish Consultation"
      // copy already tells citizens this is government/regulatory/
      // university-only -- that promise had no backend enforcement at all
      // before this check.
      const [org] = await db.select({ verificationStatus: organizations.verificationStatus }).from(organizations).where(eq(organizations.id, input.organizationId)).limit(1);
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organization not found." });
      if (org.verificationStatus !== "verified") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only verified organizations can publish public hearings/consultations. Contact HAKI to verify this organization first." });
      }
      const slug = `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
      const [created] = await db.insert(civicHearings).values({ ...input, slug, createdByUserId: ctx.user.id, status: "scheduled" }).returning();
      await db.insert(civicHearingAuditEvents).values({ hearingId: created.id, actorUserId: ctx.user.id, actorRole: "editor", eventType: "created", metadata: {} });
      return created;
    }),

  updateHearingConfiguration: protectedProcedure
    .input(z.object({
      hearingId: z.number(),
      reason: z.string().trim().min(3),
      title: z.string().optional(),
      scheduledStart: z.coerce.date().optional(),
      scheduledEnd: z.coerce.date().optional(),
      venueName: z.string().optional(),
      venueAddress: z.string().optional(),
      agendaText: z.string().optional(),
      maxOralSubmissionSlots: z.number().int().min(1).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      if (!hearing) throw new TRPCError({ code: "NOT_FOUND" });
      if (!hearing.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      await requireOrgAccess(db, ctx.user.id, hearing.organizationId, "editor");
      if (["held", "minutes_published", "cancelled", "archived"].includes(hearing.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `A hearing that is ${hearing.status} can no longer be reconfigured.` });
      }

      const fieldMap: Record<string, unknown> = {};
      const before: Record<string, unknown> = {};
      for (const key of ["title", "scheduledStart", "scheduledEnd", "venueName", "venueAddress", "agendaText", "maxOralSubmissionSlots"] as const) {
        if (input[key] !== undefined) { fieldMap[key] = input[key]; before[key] = (hearing as any)[key]; }
      }
      if (Object.keys(fieldMap).length === 0) throw new TRPCError({ code: "BAD_REQUEST", message: "No fields supplied to update." });

      await db.transaction(async (tx) => {
        for (const key of Object.keys(fieldMap)) {
          await tx.insert(civicHearingCorrections).values({
            hearingId: input.hearingId, correctedByUserId: ctx.user.id, correctionType: "configuration_update",
            fieldName: key, previousValueJson: before[key] as any, newValueJson: fieldMap[key] as any, reason: input.reason,
          });
        }
        await tx.update(civicHearings).set({ ...fieldMap, updatedAt: new Date() }).where(eq(civicHearings.id, input.hearingId));
      });
      const [updated] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      return updated;
    }),

  openRegistration: protectedProcedure
    .input(z.object({ hearingId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      if (!hearing) throw new TRPCError({ code: "NOT_FOUND" });
      if (!hearing.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      const access = await requireOrgAccess(db, ctx.user.id, hearing.organizationId, "admin");
      if (hearing.status !== "scheduled") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a scheduled hearing can open registration (current status: ${hearing.status}).` });

      await db.update(civicHearings).set({ status: "registration_open", updatedAt: new Date() }).where(eq(civicHearings.id, input.hearingId));
      await db.insert(civicHearingAuditEvents).values({ hearingId: hearing.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "registration_opened", metadata: {} });
      const [updated] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      await upsertEngagementIndex(db, {
        domainType: "hearing", domainEntityId: updated.id, organizationId: updated.organizationId,
        title: updated.title, slug: updated.slug, status: updated.status,
        jurisdiction: updated.jurisdiction, county: updated.county, participationClosesAt: updated.registrationClosesAt,
      });
      return updated;
    }),

  closeRegistration: protectedProcedure
    .input(z.object({ hearingId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      if (!hearing) throw new TRPCError({ code: "NOT_FOUND" });
      if (!hearing.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      const access = await requireOrgAccess(db, ctx.user.id, hearing.organizationId, "admin");
      if (hearing.status !== "registration_open") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a hearing with open registration can close it (current status: ${hearing.status}).` });

      await db.update(civicHearings).set({ status: "registration_closed", updatedAt: new Date() }).where(eq(civicHearings.id, input.hearingId));
      await db.insert(civicHearingAuditEvents).values({ hearingId: hearing.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "registration_closed", metadata: {} });
      const [updated] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      return updated;
    }),

  registerForHearing: protectedProcedure
    .input(z.object({
      hearingId: z.number(),
      registrantName: z.string().trim().min(2),
      organizationRepresenting: z.string().trim().optional(),
      submissionTopic: z.string().trim().optional(),
      submissionChannel: z.enum(["web", "ussd"]).default("web"),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      if (!hearing) throw new TRPCError({ code: "NOT_FOUND" });
      if (hearing.status !== "registration_open") throw new TRPCError({ code: "BAD_REQUEST", message: "Registration is not currently open for this hearing." });

      const [existing] = await db.select({ id: civicHearingRegistrations.id }).from(civicHearingRegistrations)
        .where(and(eq(civicHearingRegistrations.hearingId, input.hearingId), eq(civicHearingRegistrations.registrantUserId, ctx.user.id), ne(civicHearingRegistrations.status, "cancelled"))).limit(1);
      if (existing) throw new TRPCError({ code: "BAD_REQUEST", message: "You are already registered for this hearing." });

      const priorConfirmed = (await db.select({ id: civicHearingRegistrations.id }).from(civicHearingRegistrations)
        .where(and(eq(civicHearingRegistrations.hearingId, input.hearingId), eq(civicHearingRegistrations.status, "confirmed")))).length;

      const willConfirm = priorConfirmed < hearing.maxOralSubmissionSlots;
      const [registration] = await db.insert(civicHearingRegistrations).values({
        hearingId: input.hearingId,
        registrantUserId: ctx.user.id,
        registrantName: input.registrantName,
        organizationRepresenting: input.organizationRepresenting,
        submissionTopic: input.submissionTopic,
        slotNumber: willConfirm ? priorConfirmed + 1 : null,
        status: willConfirm ? "confirmed" : "waitlisted",
        submissionChannel: input.submissionChannel,
      }).returning();

      await db.insert(civicHearingAuditEvents).values({ hearingId: hearing.id, actorUserId: ctx.user.id, actorRole: "citizen", eventType: willConfirm ? "registration_confirmed" : "registration_waitlisted", metadata: { registrationId: registration.id } });
      await publishCivicNotification({
        userId: ctx.user.id,
        notificationType: "hearing_registration_receipt",
        title: willConfirm ? "Hearing speaking slot confirmed" : "Added to hearing waitlist",
        body: willConfirm
          ? `You have slot #${registration.slotNumber} at "${hearing.title}".`
          : `All slots for "${hearing.title}" are full -- you've been added to the waitlist.`,
        actionUrl: `/cipe?tab=hearings`,
        entityType: "civic_hearing",
        entityId: String(hearing.id),
      });
      return registration;
    }),

  recordAttendance: protectedProcedure
    .input(z.object({ registrationId: z.number(), status: z.enum(["attended", "no_show", "cancelled"]) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [registration] = await db.select().from(civicHearingRegistrations).where(eq(civicHearingRegistrations.id, input.registrationId)).limit(1);
      if (!registration) throw new TRPCError({ code: "NOT_FOUND" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, registration.hearingId)).limit(1);
      if (!hearing?.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      const access = await requireOrgAccess(db, ctx.user.id, hearing.organizationId, "admin");

      await db.update(civicHearingRegistrations).set({ status: input.status }).where(eq(civicHearingRegistrations.id, input.registrationId));
      await db.insert(civicHearingAuditEvents).values({ hearingId: hearing.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "attendance_recorded", metadata: { registrationId: input.registrationId, status: input.status } });
      const [updated] = await db.select().from(civicHearingRegistrations).where(eq(civicHearingRegistrations.id, input.registrationId)).limit(1);
      return updated;
    }),

  markHearingHeld: protectedProcedure
    .input(z.object({ hearingId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      if (!hearing) throw new TRPCError({ code: "NOT_FOUND" });
      if (!hearing.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      const access = await requireOrgAccess(db, ctx.user.id, hearing.organizationId, "admin");
      if (hearing.status !== "registration_closed") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a hearing with closed registration can be marked held (current status: ${hearing.status}).` });

      await db.update(civicHearings).set({ status: "held", updatedAt: new Date() }).where(eq(civicHearings.id, input.hearingId));
      await db.insert(civicHearingAuditEvents).values({ hearingId: hearing.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "held", metadata: {} });
      const [updated] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      return updated;
    }),

  publishHearingMinutes: protectedProcedure
    .input(z.object({
      hearingId: z.number(),
      minutesDocumentUrl: z.string().trim().optional(),
      transcriptText: z.string().trim().optional(),
      attendanceCount: z.number().int().min(0).optional(),
      keyIssuesRaisedJson: z.array(z.string()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      if (!hearing) throw new TRPCError({ code: "NOT_FOUND" });
      if (!hearing.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      const access = await requireOrgAccess(db, ctx.user.id, hearing.organizationId, "admin");
      if (hearing.status !== "held") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a held hearing can have its minutes published (current status: ${hearing.status}).` });

      const [minutes] = await db.insert(civicHearingMinutes).values({
        hearingId: hearing.id, publishedByUserId: ctx.user.id,
        minutesDocumentUrl: input.minutesDocumentUrl, transcriptText: input.transcriptText,
        attendanceCount: input.attendanceCount, keyIssuesRaisedJson: input.keyIssuesRaisedJson,
      }).returning();
      await db.update(civicHearings).set({ status: "minutes_published", publishedByUserId: ctx.user.id, updatedAt: new Date() }).where(eq(civicHearings.id, input.hearingId));
      await db.insert(civicHearingAuditEvents).values({ hearingId: hearing.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "minutes_published", metadata: { minutesId: minutes.id } });
      const [updated] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      await upsertEngagementIndex(db, {
        domainType: "hearing", domainEntityId: updated.id, organizationId: updated.organizationId,
        title: updated.title, slug: updated.slug, status: updated.status, jurisdiction: updated.jurisdiction, county: updated.county,
      });
      return { hearing: updated, minutes };
    }),

  getHearingAuditTrail: protectedProcedure
    .input(z.object({ hearingId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [hearing] = await db.select().from(civicHearings).where(eq(civicHearings.id, input.hearingId)).limit(1);
      if (!hearing?.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      await requireOrgAccess(db, ctx.user.id, hearing.organizationId, "viewer");
      const [auditEvents, corrections, registrations] = await Promise.all([
        db.select().from(civicHearingAuditEvents).where(eq(civicHearingAuditEvents.hearingId, input.hearingId)).orderBy(desc(civicHearingAuditEvents.createdAt)),
        db.select().from(civicHearingCorrections).where(eq(civicHearingCorrections.hearingId, input.hearingId)).orderBy(desc(civicHearingCorrections.createdAt)),
        db.select().from(civicHearingRegistrations).where(eq(civicHearingRegistrations.hearingId, input.hearingId)).orderBy(civicHearingRegistrations.slotNumber),
      ]);
      return { auditEvents, corrections, registrations };
    }),
});
