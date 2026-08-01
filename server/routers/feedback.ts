import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { feedback } from "../../drizzle/schema";

export const feedbackRouter = router({
  submit: publicProcedure
    .input(z.object({
      journeyId: z.number().optional(),
      nodeId: z.number().optional(),
      userId: z.number().optional(),
      type: z.enum(["correction", "outdated", "helpful", "unclear", "other"]),
      message: z.string().min(5).max(2000),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(feedback).values({
        journeyId: input.journeyId ?? null,
        nodeId: input.nodeId ?? null,
        userId: input.userId ?? null,
        type: input.type,
        message: input.message,
        status: "open",
      });
      return { success: true };
    }),
});
