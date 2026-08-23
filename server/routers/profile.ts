import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { users } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { sanitizeUser } from "../_core/password";

export const profileRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return sanitizeUser(ctx.user);
    const [user] = await db.select().from(users).where(eq(users.id, ctx.user.id)).limit(1);
    return sanitizeUser(user ?? ctx.user);
  }),

  update: protectedProcedure
    .input(z.object({
      name: z.string().min(1).max(100).optional(),
      county: z.string().max(100).optional(),
      lifeStage: z.string().max(64).optional(),
      preferredLanguage: z.string().max(16).optional(),
      phoneNumber: z.string().max(20).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db.update(users).set(input).where(eq(users.id, ctx.user.id));
      return { success: true };
    }),
});
