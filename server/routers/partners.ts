import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { servicePartners, partnerLocations, partnerServices, partnerReviews } from "../../drizzle/schema";
import { eq, and, desc, sql, avg } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const partnersRouter = router({
  listPartners: publicProcedure
    .input(z.object({
      partnerType: z.string().optional(),
      county: z.string().optional(),
      search: z.string().optional()
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      let query = db
        .select({
          partner: servicePartners,
          primaryLocation: partnerLocations,
          avgRating: avg(partnerReviews.rating)
        })
        .from(servicePartners)
        .leftJoin(partnerLocations, and(eq(partnerLocations.partnerId, servicePartners.id), eq(partnerLocations.isPrimary, true)))
        .leftJoin(partnerReviews, and(eq(partnerReviews.partnerId, servicePartners.id), eq(partnerReviews.status, "published")))
        .groupBy(servicePartners.id, partnerLocations.id);

      const conditions: any[] = [];
      if (input.partnerType) conditions.push(eq(servicePartners.partnerType, input.partnerType as any));
      if (input.county) conditions.push(eq(partnerLocations.county, input.county));
      if (input.search) conditions.push(sql`${servicePartners.name} LIKE ${`%${input.search}%`}`);

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      return query.orderBy(desc(servicePartners.isVerified), servicePartners.name);
    }),

  getPartnerDetail: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [partner] = await db.select().from(servicePartners).where(eq(servicePartners.slug, input.slug)).limit(1);
      if (!partner) throw new TRPCError({ code: "NOT_FOUND" });

      const locations = await db.select().from(partnerLocations).where(eq(partnerLocations.partnerId, partner.id));
      const services = await db.select().from(partnerServices).where(eq(partnerServices.partnerId, partner.id));
      const reviews = await db
        .select()
        .from(partnerReviews)
        .where(and(eq(partnerReviews.partnerId, partner.id), eq(partnerReviews.status, "published")))
        .orderBy(desc(partnerReviews.createdAt));

      return { partner, locations, services, reviews };
    }),

  submitReview: protectedProcedure
    .input(z.object({
      partnerId: z.number(),
      rating: z.number().min(1).max(5),
      comment: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(partnerReviews).values({
        partnerId: input.partnerId,
        userId: ctx.user.id,
        rating: input.rating,
        comment: input.comment,
        status: "pending"
      });

      return { success: true };
    }),

  adminCreatePartner: adminProcedure
    .input(z.object({
      name: z.string(),
      slug: z.string(),
      partnerType: z.string(),
      description: z.string().optional(),
      websiteUrl: z.string().optional(),
      isVerified: z.boolean().default(false)
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [result] = await db.insert(servicePartners).values({
        ...input,
        partnerType: input.partnerType as any,
        verificationDate: input.isVerified ? new Date() : null
      }).returning();

      return { id: result.id };
    }),

  adminAddLocation: adminProcedure
    .input(z.object({
      partnerId: z.number(),
      address: z.string(),
      county: z.string(),
      phone: z.string().optional(),
      email: z.string().optional(),
      isPrimary: z.boolean().default(false)
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(partnerLocations).values(input);
      return { success: true };
    }),

  adminAddService: adminProcedure
    .input(z.object({
      partnerId: z.number(),
      serviceName: z.string(),
      costType: z.string(),
      costAmount: z.number().optional(),
      timelineEstimate: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(partnerServices).values({
        ...input,
        costType: input.costType as any,
        costAmount: input.costAmount?.toString()
      });
      return { success: true };
    }),
});
