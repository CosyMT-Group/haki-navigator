import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { accessibilityReports, inclusionProfiles, inclusiveContentVariants } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const accessibilityRouter = router({
  submitReport: protectedProcedure
    .input(z.object({
      targetType: z.enum(['physical_location', 'digital_service', 'journey_step', 'other']),
      // Optional — no lookup UI exists yet to resolve a real record ID from
      // the free-text targetReference below (MASTER/10 Track 5.4). Never
      // default this to a placeholder value.
      targetId: z.number().optional(),
      targetReference: z.string().trim().min(2).max(500).optional(),
      accessibilityType: z.enum(['mobility', 'visual', 'hearing', 'cognitive', 'other']),
      issueDescription: z.string().trim().min(10).max(4000),
      suggestedImprovement: z.string().trim().max(2000).optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(accessibilityReports).values({
        ...input,
        userId: ctx.user.id,
        status: "reported"
      } as any);

      return { success: true };
    }),

  getInclusionProfile: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return null;
    const [profile] = await db
      .select()
      .from(inclusionProfiles)
      .where(eq(inclusionProfiles.userId, ctx.user.id))
      .limit(1);
    return profile || null;
  }),

  updateInclusionProfile: protectedProcedure
    .input(z.object({
      preferredLanguage: z.string().optional(),
      readingLevel: z.enum(['basic', 'intermediate', 'advanced']).optional(),
      assistiveTechUsed: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [existing] = await db
        .select()
        .from(inclusionProfiles)
        .where(eq(inclusionProfiles.userId, ctx.user.id))
        .limit(1);

      if (existing) {
        await db.update(inclusionProfiles).set(input).where(eq(inclusionProfiles.userId, ctx.user.id));
      } else {
        await db.insert(inclusionProfiles).values({
          ...input,
          userId: ctx.user.id
        } as any);
      }

      return { success: true };
    }),

  getContentVariants: protectedProcedure
    .input(z.object({
      contentType: z.string(),
      contentId: z.number()
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(inclusiveContentVariants)
        .where(and(
          eq(inclusiveContentVariants.originalContentType, input.contentType),
          eq(inclusiveContentVariants.originalContentId, input.contentId)
        ));
    }),

  adminListReports: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(accessibilityReports).orderBy(accessibilityReports.createdAt);
  }),

  adminListProfiles: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(inclusionProfiles);
  }),

  adminUpdateReportStatus: adminProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum(['reported', 'under_review', 'action_taken', 'dismissed'])
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(accessibilityReports).set({ status: input.status }).where(eq(accessibilityReports.id, input.id));
      return { success: true };
    }),
});
