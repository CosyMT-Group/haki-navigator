import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { opportunities } from "../../drizzle/schema";
import { eq, and, like, or } from "drizzle-orm";

export const opportunityRouter = router({
  list: publicProcedure
    .input(z.object({
      type: z.enum(["grant", "scholarship", "tender", "loan", "fellowship", "award", "volunteer", "training", "job", "service"]).optional(),
      search: z.string().optional(),
      domain: z.string().optional(),
      limit: z.number().default(20),
      offset: z.number().default(0),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { items: [], total: 0 };
      const items = await db
        .select()
        .from(opportunities)
        .where(
          and(
            eq(opportunities.isActive, true),
            input.type ? eq(opportunities.type, input.type) : undefined,
          )
        )
        .limit(input.limit)
        .offset(input.offset);
      return { items, total: items.length };
    }),

  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [item] = await db
        .select()
        .from(opportunities)
        .where(eq(opportunities.id, input.id))
        .limit(1);
      return item ?? null;
    }),
});
