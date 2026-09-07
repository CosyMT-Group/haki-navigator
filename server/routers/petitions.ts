/**
 * CIPE Six-Domain Architecture: PETITION router (migration 0081).
 *
 * Real-world grounding: Article 37 (right to petition), the Petition to
 * Parliament (Procedure) Act 2012, and County Assembly petition rules.
 * Genuinely distinct from every other CIPE domain: the INITIATOR is a
 * citizen, not an organization workspace member (requireOrgAccess governs
 * only the optional co-sponsoring organization, never the initiator's own
 * right to petition); the outcome is a signature count vs. threshold plus
 * a formal-response-obligation record, never a percentage distribution;
 * content is frozen the moment signature-collection starts, unlike
 * POLL/SURVEY/CONSULTATION configuration, which may be corrected at any
 * time pre-close.
 */
import { z } from "zod";
import { and, desc, eq, ne } from "drizzle-orm";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import {
  civicPetitions,
  civicPetitionSignatures,
  civicPetitionCorrections,
  civicPetitionAuditEvents,
} from "../../drizzle/schema";
import { requireOrgAccess } from "../_core/orgAccess";
import { upsertEngagementIndex } from "./polls";
import { publishCivicNotification } from "../_core/civicNotifications";

async function requirePetitionOwnerOrAdmin(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, user: { id: number; role: string }, petitionId: number) {
  const [petition] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, petitionId)).limit(1);
  if (!petition) throw new TRPCError({ code: "NOT_FOUND", message: "Petition not found." });
  if (petition.initiatingCitizenUserId !== user.id && user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Only the initiating citizen or a HAKI platform admin may manage this petition." });
  }
  return petition;
}

export const petitionsRouter = router({
  listPetitions: publicProcedure
    .input(z.object({ jurisdiction: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [ne(civicPetitions.status, "draft"), ne(civicPetitions.status, "archived")];
      if (input?.jurisdiction) conditions.push(eq(civicPetitions.jurisdiction, input.jurisdiction));
      return db.select().from(civicPetitions).where(and(...conditions)).orderBy(desc(civicPetitions.createdAt));
    }),

  getPetitionBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [petition] = await db.select().from(civicPetitions).where(eq(civicPetitions.slug, input.slug)).limit(1);
      if (!petition) throw new TRPCError({ code: "NOT_FOUND" });
      return petition;
    }),

  listMyPetitions: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(civicPetitions).where(eq(civicPetitions.initiatingCitizenUserId, ctx.user.id)).orderBy(desc(civicPetitions.createdAt));
  }),

  createPetition: protectedProcedure
    .input(z.object({
      title: z.string().trim().min(5).max(512),
      summaryOfIssue: z.string().trim().min(10),
      fullPetitionText: z.string().trim().min(20),
      addressedToBody: z.string().trim().min(3),
      jurisdiction: z.string().trim().optional(),
      county: z.string().trim().optional(),
      signatureThreshold: z.number().int().min(1),
      sponsoringOrganizationId: z.number().optional(),
      isDemo: z.boolean().default(false),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      // The org-workspace gate applies ONLY to the optional co-sponsor --
      // never to the citizen's own right to petition, which requires no
      // organization membership at all.
      if (input.sponsoringOrganizationId) {
        await requireOrgAccess(db, ctx.user.id, input.sponsoringOrganizationId, "editor");
      }
      const slug = `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
      const [created] = await db.insert(civicPetitions).values({
        slug,
        title: input.title,
        summaryOfIssue: input.summaryOfIssue,
        fullPetitionText: input.fullPetitionText,
        initiatingCitizenUserId: ctx.user.id,
        sponsoringOrganizationId: input.sponsoringOrganizationId,
        addressedToBody: input.addressedToBody,
        jurisdiction: input.jurisdiction,
        county: input.county,
        signatureThreshold: input.signatureThreshold,
        isDemo: input.isDemo,
        status: "draft",
      }).returning();
      await db.insert(civicPetitionAuditEvents).values({ petitionId: created.id, actorUserId: ctx.user.id, actorRole: "initiator", eventType: "created", metadata: {} });
      return created;
    }),

  updatePetitionConfiguration: protectedProcedure
    .input(z.object({
      petitionId: z.number(),
      reason: z.string().trim().min(3),
      title: z.string().optional(),
      summaryOfIssue: z.string().optional(),
      fullPetitionText: z.string().optional(),
      addressedToBody: z.string().optional(),
      signatureThreshold: z.number().int().min(1).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const petition = await requirePetitionOwnerOrAdmin(db, ctx.user, input.petitionId);
      // Content is frozen the moment signature-collection starts -- a
      // petition's legitimacy depends on signers having agreed to a fixed
      // text, unlike POLL/SURVEY/CONSULTATION configuration.
      if (petition.status !== "draft") {
        throw new TRPCError({ code: "BAD_REQUEST", message: `A petition's content can only be edited while in draft (current status: ${petition.status}).` });
      }

      const fieldMap: Record<string, unknown> = {};
      const before: Record<string, unknown> = {};
      for (const key of ["title", "summaryOfIssue", "fullPetitionText", "addressedToBody", "signatureThreshold"] as const) {
        if (input[key] !== undefined) { fieldMap[key] = input[key]; before[key] = (petition as any)[key]; }
      }
      if (Object.keys(fieldMap).length === 0) throw new TRPCError({ code: "BAD_REQUEST", message: "No fields supplied to update." });

      await db.transaction(async (tx) => {
        for (const key of Object.keys(fieldMap)) {
          await tx.insert(civicPetitionCorrections).values({
            petitionId: input.petitionId, correctedByUserId: ctx.user.id, correctionType: "configuration_update",
            fieldName: key, previousValueJson: before[key] as any, newValueJson: fieldMap[key] as any, reason: input.reason,
          });
        }
        await tx.update(civicPetitions).set({ ...fieldMap, updatedAt: new Date() }).where(eq(civicPetitions.id, input.petitionId));
      });
      const [updated] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      return updated;
    }),

  startCollecting: protectedProcedure
    .input(z.object({ petitionId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const petition = await requirePetitionOwnerOrAdmin(db, ctx.user, input.petitionId);
      if (petition.status !== "draft") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a draft petition can start collecting signatures (current status: ${petition.status}).` });

      await db.update(civicPetitions).set({ status: "collecting", updatedAt: new Date() }).where(eq(civicPetitions.id, input.petitionId));
      await db.insert(civicPetitionAuditEvents).values({ petitionId: petition.id, actorUserId: ctx.user.id, actorRole: "initiator", eventType: "collecting_started", metadata: {} });
      const [updated] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      await upsertEngagementIndex(db, {
        domainType: "petition", domainEntityId: updated.id, organizationId: updated.sponsoringOrganizationId,
        title: updated.title, slug: updated.slug, status: updated.status, jurisdiction: updated.jurisdiction, county: updated.county,
      });
      return updated;
    }),

  signPetition: protectedProcedure
    .input(z.object({
      petitionId: z.number(),
      comment: z.string().trim().max(1000).optional(),
      county: z.string().trim().optional(),
      submissionChannel: z.enum(["web", "ussd"]).default("web"),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [petition] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      if (!petition) throw new TRPCError({ code: "NOT_FOUND" });
      if (petition.status !== "collecting") throw new TRPCError({ code: "BAD_REQUEST", message: "This petition is not currently open for signatures." });

      const [existing] = await db.select({ id: civicPetitionSignatures.id }).from(civicPetitionSignatures)
        .where(and(eq(civicPetitionSignatures.petitionId, input.petitionId), eq(civicPetitionSignatures.signerUserId, ctx.user.id))).limit(1);
      if (existing) throw new TRPCError({ code: "BAD_REQUEST", message: "You have already signed this petition." });

      const { total, signatureId } = await db.transaction(async (tx) => {
        const [signature] = await tx.insert(civicPetitionSignatures).values({
          petitionId: input.petitionId, signerUserId: ctx.user.id, comment: input.comment, county: input.county, submissionChannel: input.submissionChannel,
        }).returning({ id: civicPetitionSignatures.id });
        const total = petition.totalSignatures + 1;
        const thresholdJustMet = total >= petition.signatureThreshold && petition.status === "collecting";
        await tx.update(civicPetitions).set({
          totalSignatures: total,
          status: thresholdJustMet ? "threshold_met" : petition.status,
          updatedAt: new Date(),
        }).where(eq(civicPetitions.id, input.petitionId));
        if (thresholdJustMet) {
          await tx.insert(civicPetitionAuditEvents).values({ petitionId: petition.id, actorUserId: null, actorRole: "system", eventType: "threshold_met", metadata: { totalSignatures: total } });
        }
        return { total, signatureId: signature.id };
      });
      // A real, server-issued reference code -- never fabricated
      // client-side. Derived from the signature's own permanent (DB-
      // trigger-immutable) row id, so it can always be traced back to the
      // exact real signature it names.
      const referenceCode = `PET-SIG-${signatureId}`;
      await publishCivicNotification({
        userId: ctx.user.id,
        notificationType: "petition_signature_receipt",
        title: "Petition signature recorded",
        body: `Your signature on "${petition.title}" has been recorded. Reference: ${referenceCode}`,
        actionUrl: `/cipe?tab=petitions`,
        entityType: "civic_petition",
        entityId: String(petition.id),
      });
      return { success: true, totalSignatures: total, referenceCode };
    }),

  markSubmittedToBody: adminProcedure
    .input(z.object({ petitionId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [petition] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      if (!petition) throw new TRPCError({ code: "NOT_FOUND" });
      if (petition.status !== "threshold_met") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a petition that has met its threshold can be submitted to the receiving body (current status: ${petition.status}).` });

      await db.update(civicPetitions).set({ status: "submitted_to_body", submittedToBodyAt: new Date(), updatedAt: new Date() }).where(eq(civicPetitions.id, input.petitionId));
      await db.insert(civicPetitionAuditEvents).values({ petitionId: petition.id, actorUserId: ctx.user.id, actorRole: "haki_admin", eventType: "submitted_to_body", metadata: {} });
      const [updated] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      return updated;
    }),

  recordBodyResponse: adminProcedure
    .input(z.object({ petitionId: z.number(), responseSummary: z.string().trim().min(5) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [petition] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      if (!petition) throw new TRPCError({ code: "NOT_FOUND" });
      if (petition.status !== "submitted_to_body") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a petition already submitted to its receiving body can record a response (current status: ${petition.status}).` });

      await db.update(civicPetitions).set({ status: "responded", responseReceivedAt: new Date(), responseSummary: input.responseSummary, updatedAt: new Date() }).where(eq(civicPetitions.id, input.petitionId));
      await db.insert(civicPetitionAuditEvents).values({ petitionId: petition.id, actorUserId: ctx.user.id, actorRole: "haki_admin", eventType: "response_recorded", metadata: { responseSummary: input.responseSummary } });
      const [updated] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      return updated;
    }),

  closePetition: adminProcedure
    .input(z.object({ petitionId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(civicPetitions).set({ status: "closed", updatedAt: new Date() }).where(eq(civicPetitions.id, input.petitionId));
      await db.insert(civicPetitionAuditEvents).values({ petitionId: input.petitionId, actorUserId: ctx.user.id, actorRole: "haki_admin", eventType: "closed", metadata: {} });
      const [updated] = await db.select().from(civicPetitions).where(eq(civicPetitions.id, input.petitionId)).limit(1);
      return updated;
    }),

  getPetitionAuditTrail: protectedProcedure
    .input(z.object({ petitionId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await requirePetitionOwnerOrAdmin(db, ctx.user, input.petitionId);
      const [auditEvents, corrections] = await Promise.all([
        db.select().from(civicPetitionAuditEvents).where(eq(civicPetitionAuditEvents.petitionId, input.petitionId)).orderBy(desc(civicPetitionAuditEvents.createdAt)),
        db.select().from(civicPetitionCorrections).where(eq(civicPetitionCorrections.petitionId, input.petitionId)).orderBy(desc(civicPetitionCorrections.createdAt)),
      ]);
      return { auditEvents, corrections };
    }),
});
