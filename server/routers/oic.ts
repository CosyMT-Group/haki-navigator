/**
 * Organization Intelligence Center — Decisions & Organizational Memory.
 *
 * The one genuinely new OIC capability from the master directive (§15): a
 * real decision journal per organization. Every row here is something an
 * authorized OIC user actually typed -- HAKI never infers or fabricates a
 * decision, an outcome, or a lesson. Authorization reuses resolveOicViewTarget
 * (the same owner/member/admin-dev-access check every other OIC procedure
 * uses), not a new access model.
 */
import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { oicDecisions } from "../../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { resolveOicViewTarget } from "../_core/orgAccess";

async function requireOicWriteAccess(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, user: { id: number; role: string }, organizationSlug: string) {
  const target = await resolveOicViewTarget(db, user, organizationSlug);
  if (!target) throw new TRPCError({ code: "FORBIDDEN", message: "Not authorized for this organization's Intelligence Center." });
  return target;
}

export const oicRouter = router({
  listDecisions: protectedProcedure
    .input(z.object({ organizationSlug: z.string().trim().min(1) }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const target = await requireOicWriteAccess(db, ctx.user, input.organizationSlug);
      return db.select().from(oicDecisions)
        .where(eq(oicDecisions.organizationId, target.organizationId))
        .orderBy(desc(oicDecisions.decidedAt));
    }),

  createDecision: protectedProcedure
    .input(z.object({
      organizationSlug: z.string().trim().min(1),
      title: z.string().trim().min(3).max(255),
      reason: z.string().trim().min(3),
      supportingEvidence: z.string().trim().max(2000).optional(),
      actionTaken: z.string().trim().max(2000).optional(),
      expectedOutcome: z.string().trim().max(2000).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const target = await requireOicWriteAccess(db, ctx.user, input.organizationSlug);
      const [created] = await db.insert(oicDecisions).values({
        organizationId: target.organizationId,
        createdByUserId: ctx.user.id,
        title: input.title,
        reason: input.reason,
        supportingEvidence: input.supportingEvidence || null,
        actionTaken: input.actionTaken || null,
        expectedOutcome: input.expectedOutcome || null,
        status: "open",
      }).returning();
      return created;
    }),

  recordOutcome: protectedProcedure
    .input(z.object({
      organizationSlug: z.string().trim().min(1),
      decisionId: z.number().int(),
      actualOutcome: z.string().trim().min(3).max(2000),
      lessons: z.string().trim().max(2000).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const target = await requireOicWriteAccess(db, ctx.user, input.organizationSlug);

      // Never trust a client-supplied decision id -- confirm it genuinely
      // belongs to this organization before writing to it.
      const [existing] = await db.select({ id: oicDecisions.id }).from(oicDecisions)
        .where(and(eq(oicDecisions.id, input.decisionId), eq(oicDecisions.organizationId, target.organizationId)))
        .limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Decision not found for this organization." });

      const [updated] = await db.update(oicDecisions)
        .set({
          actualOutcome: input.actualOutcome,
          lessons: input.lessons || null,
          status: "outcome_recorded",
          outcomeRecordedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(oicDecisions.id, input.decisionId))
        .returning();
      return updated;
    }),
});
