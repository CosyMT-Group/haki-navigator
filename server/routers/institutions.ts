import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { institutions, serviceCatalogue, serviceMetricDefinitions, metricObservations, correctionRequests } from "../../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const institutionsRouter = router({
  getMyInstitution: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return null;
    const [institution] = await db
      .select()
      .from(institutions)
      .where(eq(institutions.adminUserId, ctx.user.id))
      .limit(1);
    return institution || null;
  }),

  updateServiceCatalogue: protectedProcedure
    .input(z.object({
      id: z.number().optional(),
      serviceName: z.string(),
      serviceDescription: z.string().optional(),
      serviceCategory: z.string().optional(),
      statedDeliveryTimeLabel: z.string().optional(),
      operatingHours: z.string().optional(),
      serviceChannel: z.enum(['in_person', 'online', 'phone', 'hybrid', 'other']),
      officialSourceUrl: z.string().optional(),
      isActive: z.boolean().default(true)
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [institution] = await db
        .select()
        .from(institutions)
        .where(eq(institutions.adminUserId, ctx.user.id))
        .limit(1);

      if (!institution) throw new TRPCError({ code: "FORBIDDEN", message: "User is not an institution admin" });

      if (input.id) {
        await db.update(serviceCatalogue).set({
          ...input,
          lastVerifiedAt: new Date()
        }).where(and(eq(serviceCatalogue.id, input.id), eq(serviceCatalogue.institutionId, institution.id)));
      } else {
        await db.insert(serviceCatalogue).values({
          ...input,
          institutionId: institution.id,
          lastVerifiedAt: new Date()
        } as any);
      }

      return { success: true };
    }),

  addMetricDefinition: protectedProcedure
    .input(z.object({
      metricName: z.string(),
      metricDescription: z.string().optional(),
      unit: z.string().optional(),
      collectionMethod: z.enum(['self_reported', 'citizen_reported', 'operational_data', 'survey', 'other']),
      methodology: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [institution] = await db
        .select()
        .from(institutions)
        .where(eq(institutions.adminUserId, ctx.user.id))
        .limit(1);

      if (!institution) throw new TRPCError({ code: "FORBIDDEN", message: "User is not an institution admin" });

      await db.insert(serviceMetricDefinitions).values({
        ...input,
        institutionId: institution.id
      } as any);

      return { success: true };
    }),

  recordObservation: protectedProcedure
    .input(z.object({
      metricDefinitionId: z.number(),
      observedValue: z.number(),
      observationDate: z.string(),
      sampleSize: z.number().optional(),
      sourceNote: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [definition] = await db
        .select()
        .from(serviceMetricDefinitions)
        .where(eq(serviceMetricDefinitions.id, input.metricDefinitionId))
        .limit(1);

      if (!definition) throw new TRPCError({ code: "NOT_FOUND" });

      const [institution] = await db
        .select()
        .from(institutions)
        .where(and(eq(institutions.id, definition.institutionId), eq(institutions.adminUserId, ctx.user.id)))
        .limit(1);

      if (!institution) throw new TRPCError({ code: "FORBIDDEN" });

      await db.insert(metricObservations).values({
        ...input,
        observedValue: input.observedValue.toString(),
        observationDate: new Date(input.observationDate),
        recordedBy: ctx.user.id,
        dataQualityState: "raw"
      } as any);

      return { success: true };
    }),

  getDashboard: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [institution] = await db
      .select()
      .from(institutions)
      .where(eq(institutions.adminUserId, ctx.user.id))
      .limit(1);

    if (!institution) return null;

    const catalogue = await db
      .select()
      .from(serviceCatalogue)
      .where(eq(serviceCatalogue.institutionId, institution.id))
      .orderBy(serviceCatalogue.serviceName);

    const metrics = await db
      .select()
      .from(serviceMetricDefinitions)
      .where(eq(serviceMetricDefinitions.institutionId, institution.id));

    const observations = await db
      .select()
      .from(metricObservations)
      .innerJoin(serviceMetricDefinitions, eq(metricObservations.metricDefinitionId, serviceMetricDefinitions.id))
      .where(eq(serviceMetricDefinitions.institutionId, institution.id))
      .orderBy(desc(metricObservations.observationDate))
      .limit(20);

    return { institution, catalogue, metrics, observations };
  }),

  adminListInstitutions: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(institutions).orderBy(institutions.name);
  }),

  adminVerifyInstitution: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(institutions).set({
        isVerified: true,
        verifiedAt: new Date(),
        verifiedBy: ctx.user.id
      }).where(eq(institutions.id, input.id));
      return { success: true };
    }),

  adminAssignAdmin: adminProcedure
    .input(z.object({ id: z.number(), adminUserId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(institutions).set({ adminUserId: input.adminUserId }).where(eq(institutions.id, input.id));
      return { success: true };
    }),

  adminUpdateMetric: adminProcedure
    .input(z.object({
      id: z.number(),
      data: z.any()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(serviceMetricDefinitions).set(input.data).where(eq(serviceMetricDefinitions.id, input.id));
      return { success: true };
    }),

  adminModerateMetric: adminProcedure
    .input(z.object({ id: z.number(), action: z.enum(['reviewed', 'verified', 'disputed']) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(metricObservations).set({ dataQualityState: input.action }).where(eq(metricObservations.id, input.id));
      return { success: true };
    }),

  submitCorrectionRequest: protectedProcedure
    .input(z.object({
      institutionId: z.number(),
      relatedEntityType: z.string().optional(),
      relatedEntityId: z.number().optional(),
      requestDescription: z.string().min(10, "Description must be at least 10 characters")
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.insert(correctionRequests).values({
        institutionId: input.institutionId,
        relatedEntityType: input.relatedEntityType,
        relatedEntityId: input.relatedEntityId,
        requestDescription: input.requestDescription,
        status: "open",
        requestedBy: ctx.user.id
      } as any);
      return { success: true };
    }),
});
