import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { businessProfiles, businessClaims, businessServiceOfferings, businessFeedback, businessResponses, businessModerationEvents } from "../../drizzle/schema";
import { eq, and, desc, like, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const businessesRouter = router({
  searchBusinesses: protectedProcedure
    .input(z.object({
      query: z.string().optional(),
      category: z.string().optional(),
      area: z.string().optional(),
      page: z.number().default(1),
      limit: z.number().default(20)
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      
      let whereClause: any = undefined;
      if (input.query || input.category || input.area) {
        const conditions = [];
        if (input.query) conditions.push(or(like(businessProfiles.name, `%${input.query}%`), like(businessProfiles.tradingName, `%${input.query}%`)));
        if (input.category) conditions.push(eq(businessProfiles.category, input.category));
        if (input.area) conditions.push(eq(businessProfiles.area, input.area));
        whereClause = and(...conditions);
      }

      return db
        .select()
        .from(businessProfiles)
        .where(whereClause)
        .limit(input.limit)
        .offset((input.page - 1) * input.limit)
        .orderBy(businessProfiles.name);
    }),

  getBusinessProfile: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [profile] = await db
        .select()
        .from(businessProfiles)
        .where(eq(businessProfiles.slug, input.slug))
        .limit(1);

      if (!profile) throw new TRPCError({ code: "NOT_FOUND" });

      const offerings = await db
        .select()
        .from(businessServiceOfferings)
        .where(eq(businessServiceOfferings.businessProfileId, profile.id))
        .orderBy(businessServiceOfferings.offeringName);

      return { profile, offerings };
    }),

  submitClaimRequest: protectedProcedure
    .input(z.object({
      businessProfileId: z.number(),
      claimDescription: z.string(),
      evidenceUrl: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(businessClaims).values({
        ...input,
        userId: ctx.user.id,
        status: "pending"
      } as any);

      await db.update(businessProfiles).set({ claimStatus: "pending" }).where(eq(businessProfiles.id, input.businessProfileId));

      return { success: true };
    }),

  submitFeedback: protectedProcedure
    .input(z.object({
      businessProfileId: z.number(),
      experienceType: z.enum(['positive', 'neutral', 'negative', 'question']),
      feedbackText: z.string(),
      isAnonymous: z.boolean().default(false)
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(businessFeedback).values({
        ...input,
        submittedByUserId: ctx.user.id,
        isPrivateToBusinessOnly: true,
        moderationStatus: "pending"
      } as any);

      return { success: true };
    }),

  getMyBusinessDashboard: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [profile] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
      .limit(1);

    if (!profile) return null;

    const offerings = await db
      .select()
      .from(businessServiceOfferings)
      .where(eq(businessServiceOfferings.businessProfileId, profile.id));

    const feedback = await db
      .select()
      .from(businessFeedback)
      .where(eq(businessFeedback.businessProfileId, profile.id))
      .orderBy(desc(businessFeedback.submittedAt));

    return { profile, offerings, feedback };
  }),

  respondToFeedback: protectedProcedure
    .input(z.object({
      feedbackId: z.number(),
      responseText: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [feedback] = await db
        .select()
        .from(businessFeedback)
        .where(eq(businessFeedback.id, input.feedbackId))
        .limit(1);

      if (!feedback) throw new TRPCError({ code: "NOT_FOUND" });

      const [profile] = await db
        .select()
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, feedback.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id)))
        .limit(1);

      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      await db.insert(businessResponses).values({
        ...input,
        respondedByUserId: ctx.user.id
      } as any);

      return { success: true };
    }),

  adminListBusinesses: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(businessProfiles).orderBy(businessProfiles.name);
  }),

  adminApproveClaim: adminProcedure
    .input(z.object({ claimId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [claim] = await db
        .select()
        .from(businessClaims)
        .where(eq(businessClaims.id, input.claimId))
        .limit(1);

      if (!claim) throw new TRPCError({ code: "NOT_FOUND" });

      await db.update(businessClaims).set({
        status: "approved",
        reviewedBy: ctx.user.id,
        reviewedAt: new Date()
      }).where(eq(businessClaims.id, input.claimId));

      await db.update(businessProfiles).set({
        claimStatus: "claimed",
        claimedByUserId: claim.userId
      }).where(eq(businessProfiles.id, claim.businessProfileId));

      return { success: true };
    }),

  adminVerifyBusiness: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(businessProfiles).set({
        claimStatus: "verified",
        // verifiedAt: new Date(), // verifiedAt is missing in schema, using updatedAt instead
        updatedAt: new Date(),
        // verifiedBy: ctx.user.id // verifiedBy is missing in schema
      } as any).where(eq(businessProfiles.id, input.id));
      return { success: true };
    }),

  adminModerateFeedback: adminProcedure
    .input(z.object({ id: z.number(), action: z.enum(['approved', 'rejected']) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(businessFeedback).set({ moderationStatus: input.action }).where(eq(businessFeedback.id, input.id));
      await db.insert(businessModerationEvents).values({
        feedbackId: input.id,
        moderatorId: ctx.user.id,
        action: input.action === 'approved' ? 'approved' : 'rejected'
      } as any);
      return { success: true };
    }),

  adminListClaims: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(businessClaims).orderBy(desc(businessClaims.createdAt));
  }),

  adminListFeedback: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(businessFeedback).orderBy(desc(businessFeedback.submittedAt));
  }),
});
