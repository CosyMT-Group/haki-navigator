import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { accessibilityReports, inclusionProfiles, inclusiveContentVariants } from "../../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const accessibilityRouter = router({
  submitReport: protectedProcedure
    .input(z.object({
      targetType: z.enum(['physical_location', 'digital_service', 'journey_step', 'other']),
      targetId: z.number(),
      accessibilityType: z.enum(['mobility', 'visual', 'hearing', 'cognitive', 'other']),
      issueDescription: z.string(),
      suggestedImprovement: z.string().optional()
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
    return db
      .select()
      .from(accessibilityReports)
      .orderBy(desc(accessibilityReports.createdAt))
      .limit(200);
  }),

  adminListProfiles: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(inclusionProfiles)
      .orderBy(desc(inclusionProfiles.updatedAt))
      .limit(200);
  }),

  adminAddContentVariant: adminProcedure
    .input(z.object({
      originalContentType: z.string(),
      originalContentId: z.number(),
      variantType: z.enum(["simplified_text", "audio_transcript", "braille_ready", "sign_language_video"]),
      variantContent: z.string().min(1),
      language: z.string().default("sw")
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.insert(inclusiveContentVariants).values(input as any);
      return { success: true };
    }),

  adminDeleteContentVariant: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.delete(inclusiveContentVariants).where(eq(inclusiveContentVariants.id, input.id));
      return { success: true };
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
