import { z } from "zod";
import { router, publicProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { resources, resourceCategories } from "../../drizzle/schema";
import { eq, and, desc, sql, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const resourcesRouter = router({
  listCategories: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(resourceCategories).orderBy(resourceCategories.name);
  }),

  listResources: publicProcedure
    .input(z.object({
      categoryId: z.number().optional(),
      resourceType: z.string().optional(),
      search: z.string().optional(),
      isFeatured: z.boolean().optional()
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      let query = db.select().from(resources);
      const conditions = [];

      if (input.categoryId) conditions.push(eq(resources.categoryId, input.categoryId));
      if (input.resourceType) conditions.push(eq(resources.resourceType, input.resourceType as any));
      if (input.isFeatured) conditions.push(eq(resources.isFeatured, true));
      if (input.search) conditions.push(sql`${resources.title} LIKE ${`%${input.search}%`}`);

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      return query.orderBy(desc(resources.isFeatured), desc(resources.createdAt));
    }),

  getResource: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [resource] = await db.select().from(resources).where(eq(resources.slug, input.slug)).limit(1);
      if (!resource) throw new TRPCError({ code: "NOT_FOUND" });

      // Increment view count
      await db.update(resources).set({ viewCount: resource.viewCount + 1 }).where(eq(resources.id, resource.id));

      return resource;
    }),

  searchResources: publicProcedure
    .input(z.object({ q: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(resources)
        .where(
          or(
            sql`${resources.title} LIKE ${`%${input.q}%`}`,
            sql`${resources.description} LIKE ${`%${input.q}%`}`
          )
        )
        .orderBy(desc(resources.isFeatured), desc(resources.viewCount))
        .limit(20);
    }),

  trackDownload: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [resource] = await db.select().from(resources).where(eq(resources.id, input.id)).limit(1);
      if (!resource) throw new TRPCError({ code: "NOT_FOUND" });

      await db.update(resources).set({ downloadCount: resource.downloadCount + 1 }).where(eq(resources.id, resource.id));
      return { success: true };
    }),

  adminCreateResource: adminProcedure
    .input(z.object({
      categoryId: z.number(),
      title: z.string(),
      slug: z.string(),
      description: z.string().optional(),
      resourceType: z.string(),
      content: z.string().optional(),
      fileUrl: z.string().optional(),
      fileFormat: z.string().optional(),
      fileSize: z.number().optional(),
      isFeatured: z.boolean().default(false)
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [result] = await db.insert(resources).values({
        ...input,
        resourceType: input.resourceType as any
      }).returning();

      return { id: result.id };
    }),

  adminUpdateResource: adminProcedure
    .input(z.object({
      id: z.number(),
      data: z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        content: z.string().optional(),
        resourceType: z.string().optional(),
        fileUrl: z.string().optional(),
        fileFormat: z.string().optional(),
        fileSize: z.number().optional(),
        isFeatured: z.boolean().optional(),
        categoryId: z.number().optional(),
      })
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [existing] = await db.select().from(resources).where(eq(resources.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await db.update(resources).set(input.data as any).where(eq(resources.id, input.id));
      return { success: true };
    }),

  adminDeleteResource: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [existing] = await db.select().from(resources).where(eq(resources.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await db.delete(resources).where(eq(resources.id, input.id));
      return { success: true };
    }),
});
