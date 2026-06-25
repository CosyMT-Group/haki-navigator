import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { householdMembers, delegations, users } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";

export const householdRouter = router({
  // List household members
  listMembers: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(householdMembers)
      .where(eq(householdMembers.ownerId, ctx.user.id));
  }),

  // Add a household member
  addMember: protectedProcedure
    .input(z.object({
      memberName: z.string().min(1).max(100),
      relationship: z.string().min(1).max(64),
      dateOfBirth: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [result] = await db.insert(householdMembers).values({
        ownerId: ctx.user.id,
        memberName: input.memberName,
        relationship: input.relationship,
        dateOfBirth: input.dateOfBirth ?? null,
        notes: input.notes ?? null,
      });
      return { id: (result as any).insertId };
    }),

  // Remove a household member
  removeMember: protectedProcedure
    .input(z.object({ memberId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db
        .delete(householdMembers)
        .where(and(eq(householdMembers.id, input.memberId), eq(householdMembers.ownerId, ctx.user.id)));
      return { success: true };
    }),

  // List delegations (where I am the delegate)
  myDelegations: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(delegations)
      .where(and(eq(delegations.delegateId, ctx.user.id), eq(delegations.isActive, true)));
  }),

  // Grant delegation to another user
  grantDelegation: protectedProcedure
    .input(z.object({
      delegateId: z.number(),
      scope: z.array(z.string()).min(1),
      expiresAt: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [result] = await db.insert(delegations).values({
        delegatorId: ctx.user.id,
        delegateId: input.delegateId,
        scope: input.scope,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        isActive: true,
      });
      return { id: (result as any).insertId };
    }),

  // Revoke a delegation
  revokeDelegation: protectedProcedure
    .input(z.object({ delegationId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db
        .update(delegations)
        .set({ isActive: false })
        .where(and(eq(delegations.id, input.delegationId), eq(delegations.delegatorId, ctx.user.id)));
      return { success: true };
    }),
});
