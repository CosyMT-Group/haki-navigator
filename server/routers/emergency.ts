import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { emergencyContacts } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export const emergencyRouter = router({
  listContacts: publicProcedure
    .input(z.object({ category: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true));
    }),
});
