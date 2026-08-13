import { z } from "zod";
import { router, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { supportTickets, ticketMessages, platformFeedback } from "../../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const supportRouter = router({
  createTicket: protectedProcedure
    .input(z.object({
      subject: z.string(),
      category: z.string(),
      priority: z.string().default("medium"),
      message: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [ticket] = await db.insert(supportTickets).values({
        userId: ctx.user.id,
        subject: input.subject,
        category: input.category as any,
        priority: input.priority as any,
        status: "open"
      }).returning();

      await db.insert(ticketMessages).values({
        ticketId: ticket.id,
        senderId: ctx.user.id,
        message: input.message,
        isAdminMessage: false
      });

      return { id: ticket.id };
    }),

  listMyTickets: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, ctx.user.id))
      .orderBy(desc(supportTickets.createdAt));
  }),

  getTicket: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [ticket] = await db
        .select()
        .from(supportTickets)
        .where(and(eq(supportTickets.id, input.id), eq(supportTickets.userId, ctx.user.id)))
        .limit(1);

      if (!ticket) throw new TRPCError({ code: "NOT_FOUND" });

      const messages = await db
        .select()
        .from(ticketMessages)
        .where(eq(ticketMessages.ticketId, ticket.id))
        .orderBy(ticketMessages.createdAt);

      return { ticket, messages };
    }),

  replyToTicket: protectedProcedure
    .input(z.object({
      ticketId: z.number().int().positive(),
      message: z.string().trim().min(1).max(5000),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [ticket] = await db
        .select({ id: supportTickets.id, status: supportTickets.status })
        .from(supportTickets)
        .where(and(eq(supportTickets.id, input.ticketId), eq(supportTickets.userId, ctx.user.id)))
        .limit(1);

      if (!ticket) throw new TRPCError({ code: "NOT_FOUND" });
      if (ticket.status !== "open" && ticket.status !== "in_progress") {
        throw new TRPCError({ code: "CONFLICT", message: "This ticket is no longer open for replies." });
      }

      await db.insert(ticketMessages).values({
        ticketId: ticket.id,
        senderId: ctx.user.id,
        message: input.message,
        isAdminMessage: false,
      });

      return { success: true };
    }),

  submitFeedback: protectedProcedure
    .input(z.object({
      rating: z.number().min(1).max(5),
      category: z.string().optional(),
      comment: z.string().optional(),
      isPublic: z.boolean().default(false)
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(platformFeedback).values({
        userId: ctx.user.id,
        ...input
      });

      return { success: true };
    }),

  adminListTickets: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
  }),

  adminListFeedback: adminProcedure.query(async () => {
    try {
      const db = await getDb();
      if (!db) return [];
      return await db.select().from(platformFeedback);
    } catch {
      return [];
    }
  }),

  adminResolveTicket: adminProcedure
    .input(z.object({ ticketId: z.number().optional(), id: z.number().optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const targetId = input.ticketId ?? input.id;
      if (!targetId) throw new TRPCError({ code: "BAD_REQUEST" });
      await db.update(supportTickets).set({ status: "resolved" as any }).where(eq(supportTickets.id, targetId));
      return { success: true };
    }),

  adminUpdateTicket: adminProcedure
    .input(z.object({
      id: z.number(),
      status: z.string().optional(),
      priority: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(supportTickets).set({
        status: input.status as any,
        priority: input.priority as any
      }).where(eq(supportTickets.id, input.id));

      return { success: true };
    }),

  adminReply: adminProcedure
    .input(z.object({
      ticketId: z.number(),
      message: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(ticketMessages).values({
        ticketId: input.ticketId,
        senderId: ctx.user.id,
        message: input.message,
        isAdminMessage: true
      });

      await db.update(supportTickets).set({ status: "in_progress" }).where(eq(supportTickets.id, input.ticketId));

      return { success: true };
    }),
});
