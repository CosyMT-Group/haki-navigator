import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { notices, noticeSources, noticeReads, noticeSaves, noticeVersions, noticeReviewEvents } from "../../drizzle/schema";
import { eq, and, desc, count, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const noticesRouter = router({
  getHomeNotices: publicProcedure.query(async ({ ctx }) => {
    try {
      const db = await getDb();
      if (!db) return [];

      const results = await db
        .select({
          id: notices.id,
          slug: notices.slug,
          title: notices.title,
          headline: notices.headline,
          category: notices.category,
          plainLanguageSummary: notices.plainLanguageSummary,
          publicationDate: notices.publicationDate,
          verificationStatus: notices.verificationStatus,
          publishedAt: notices.publishedAt,
          sourceName: noticeSources.shortName,
          authorityType: noticeSources.authorityType,
        })
        .from(notices)
        .leftJoin(noticeSources, eq(notices.sourceId, noticeSources.id))
        .where(eq(notices.isPublished, true))
        .orderBy(desc(notices.publishedAt))
        .limit(3);

      if (!ctx.user) return results.map(n => ({ ...n, isRead: false, isSaved: false }));

      const readIds = await db
        .select({ noticeId: noticeReads.noticeId })
        .from(noticeReads)
        .where(eq(noticeReads.userId, ctx.user.id));

      const savedIds = await db
        .select({ noticeId: noticeSaves.noticeId })
        .from(noticeSaves)
        .where(eq(noticeSaves.userId, ctx.user.id));

      const readSet = new Set(readIds.map(r => r.noticeId));
      const savedSet = new Set(savedIds.map(s => s.noticeId));

      return results.map(n => ({
        ...n,
        isRead: readSet.has(n.id),
        isSaved: savedSet.has(n.id)
      }));
    } catch (err) {
      console.warn("[notices.getHomeNotices] DB error, returning empty:", (err as Error).message);
      return [];
    }
  }),

  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    try {
      const db = await getDb();
      if (!db) return 0;

      const [totalPublished] = await db
        .select({ value: count() })
        .from(notices)
        .where(eq(notices.isPublished, true));

      const [totalRead] = await db
        .select({ value: count() })
        .from(noticeReads)
        .where(eq(noticeReads.userId, ctx.user.id));

      return Math.max(0, (totalPublished?.value || 0) - (totalRead?.value || 0));
    } catch (err) {
      console.warn("[notices.getUnreadCount] DB error, returning 0:", (err as Error).message);
      return 0;
    }
  }),

  listNotices: publicProcedure
    .input(z.object({
      sourceId: z.number().optional(),
      category: z.string().optional(),
      search: z.string().optional(),
      page: z.number().default(1),
      limit: z.number().default(20)
    }))
    .query(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) return { items: [], total: 0 };

        const offset = (input.page - 1) * input.limit;
        const conditions = [eq(notices.isPublished, true)];

        if (input.sourceId) conditions.push(eq(notices.sourceId, input.sourceId));
        if (input.category) conditions.push(eq(notices.category, input.category as any));
        if (input.search) conditions.push(sql`${notices.title} LIKE ${`%${input.search}%`}`);

        const [total] = await db
          .select({ value: count() })
          .from(notices)
          .where(and(...conditions));

        const results = await db
          .select({
            id: notices.id,
            slug: notices.slug,
            title: notices.title,
            headline: notices.headline,
            category: notices.category,
            plainLanguageSummary: notices.plainLanguageSummary,
            publicationDate: notices.publicationDate,
            verificationStatus: notices.verificationStatus,
            publishedAt: notices.publishedAt,
            sourceName: noticeSources.shortName,
            authorityType: noticeSources.authorityType,
          })
          .from(notices)
          .leftJoin(noticeSources, eq(notices.sourceId, noticeSources.id))
          .where(and(...conditions))
          .orderBy(desc(notices.publishedAt))
          .limit(input.limit)
          .offset(offset);

        if (!ctx.user) return { items: results.map(n => ({ ...n, isRead: false, isSaved: false })), total: total?.value || 0 };

        const readIds = await db
          .select({ noticeId: noticeReads.noticeId })
          .from(noticeReads)
          .where(eq(noticeReads.userId, ctx.user.id));

        const savedIds = await db
          .select({ noticeId: noticeSaves.noticeId })
          .from(noticeSaves)
          .where(eq(noticeSaves.userId, ctx.user.id));

        const readSet = new Set(readIds.map(r => r.noticeId));
        const savedSet = new Set(savedIds.map(s => s.noticeId));

        return {
          items: results.map(n => ({
            ...n,
            isRead: readSet.has(n.id),
            isSaved: savedSet.has(n.id)
          })),
          total: total?.value || 0
        };
      } catch (err) {
        console.warn("[notices.listNotices] DB error, returning empty:", (err as Error).message);
        return { items: [], total: 0 };
      }
    }),

  getNotice: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

        const [notice] = await db
          .select({
            id: notices.id,
            slug: notices.slug,
            title: notices.title,
            headline: notices.headline,
            category: notices.category,
            plainLanguageSummary: notices.plainLanguageSummary,
            bodyHtml: notices.bodyHtml,
            originalUrl: notices.originalUrl,
            publicationDate: notices.publicationDate,
            effectiveDate: notices.effectiveDate,
            deadlineDate: notices.deadlineDate,
            affectedGroups: notices.affectedGroups,
            whatChanged: notices.whatChanged,
            previousPosition: notices.previousPosition,
            whatToDoNext: notices.whatToDoNext,
            verificationStatus: notices.verificationStatus,
            reviewedBy: notices.reviewedBy,
            reviewedAt: notices.reviewedAt,
            isPublished: notices.isPublished,
            publishedAt: notices.publishedAt,
            sourceId: notices.sourceId,
            sourceName: noticeSources.name,
            sourceShortName: noticeSources.shortName,
            authorityType: noticeSources.authorityType,
          })
          .from(notices)
          .leftJoin(noticeSources, eq(notices.sourceId, noticeSources.id))
          .where(eq(notices.slug, input.slug))
          .limit(1);

        if (!notice) throw new TRPCError({ code: "NOT_FOUND", message: "Notice not found" });

        if (ctx.user) {
          const [existing] = await db
            .select({ id: noticeReads.id })
            .from(noticeReads)
            .where(and(eq(noticeReads.noticeId, notice.id), eq(noticeReads.userId, ctx.user.id)))
            .limit(1);
          if (existing) {
            await db.update(noticeReads).set({ readAt: new Date() }).where(eq(noticeReads.id, existing.id));
          } else {
            await db.insert(noticeReads).values({ noticeId: notice.id, userId: ctx.user.id, readAt: new Date() });
          }
        }

        return notice;
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to load notice" });
      }
    }),

  markRead: protectedProcedure
    .input(z.object({ noticeId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) return { success: false };

        const [existingRead] = await db
          .select({ id: noticeReads.id })
          .from(noticeReads)
          .where(and(eq(noticeReads.noticeId, input.noticeId), eq(noticeReads.userId, ctx.user.id)))
          .limit(1);
        if (existingRead) {
          await db.update(noticeReads).set({ readAt: new Date() }).where(eq(noticeReads.id, existingRead.id));
        } else {
          await db.insert(noticeReads).values({ noticeId: input.noticeId, userId: ctx.user.id, readAt: new Date() });
        }

        return { success: true };
      } catch (err) {
        console.warn("[notices.markRead] DB error:", (err as Error).message);
        return { success: false };
      }
    }),

  markAllRead: protectedProcedure
    .mutation(async ({ ctx }) => {
      try {
        const db = await getDb();
        if (!db) return { success: false };

        const publishedNotices = await db
          .select({ id: notices.id })
          .from(notices)
          .where(eq(notices.isPublished, true));

        for (const notice of publishedNotices) {
          const [existing] = await db
            .select({ id: noticeReads.id })
            .from(noticeReads)
            .where(and(eq(noticeReads.noticeId, notice.id), eq(noticeReads.userId, ctx.user.id)))
            .limit(1);

          if (!existing) {
            await db.insert(noticeReads).values({
              noticeId: notice.id,
              userId: ctx.user.id,
              readAt: new Date()
            });
          }
        }

        return { success: true };
      } catch (err) {
        console.warn("[notices.markAllRead] DB error:", (err as Error).message);
        return { success: false };
      }
    }),

  toggleSave: protectedProcedure
    .input(z.object({ noticeId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) return { success: false };

        const [existing] = await db
          .select()
          .from(noticeSaves)
          .where(and(eq(noticeSaves.noticeId, input.noticeId), eq(noticeSaves.userId, ctx.user.id)))
          .limit(1);

        if (existing) {
          await db.delete(noticeSaves).where(eq(noticeSaves.id, existing.id));
          return { saved: false };
        } else {
          await db.insert(noticeSaves).values({
            noticeId: input.noticeId,
            userId: ctx.user.id,
            savedAt: new Date()
          });
          return { saved: true };
        }
      } catch (err) {
        console.warn("[notices.toggleSave] DB error:", (err as Error).message);
        return { success: false };
      }
    }),

  getSourceList: publicProcedure.query(async () => {
    try {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(noticeSources).where(eq(noticeSources.isVerified, true));
    } catch (err) {
      console.warn("[notices.getSourceList] DB error:", (err as Error).message);
      return [];
    }
  }),

  adminCreateNotice: adminProcedure
    .input(z.object({
      sourceId: z.number(),
      title: z.string(),
      slug: z.string(),
      category: z.string(),
      headline: z.string(),
      plainLanguageSummary: z.string().optional(),
      bodyHtml: z.string().optional(),
      originalUrl: z.string().optional(),
      publicationDate: z.string().optional(),
      effectiveDate: z.string().optional(),
      deadlineDate: z.string().optional(),
      affectedGroups: z.string().optional(),
      whatChanged: z.string().optional(),
      previousPosition: z.string().optional(),
      whatToDoNext: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.insert(notices).values({
        ...input,
        publicationDate: input.publicationDate ?? null,
        effectiveDate: input.effectiveDate ?? null,
        deadlineDate: input.deadlineDate ?? null,
        category: input.category as any,
        isPublished: false,
        verificationStatus: "unverified"
      });

      return { success: true };
    }),

  adminUpdateNotice: adminProcedure
    .input(z.object({
      id: z.number(),
      data: z.any()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [existing] = await db.select().from(notices).where(eq(notices.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      const [lastVersion] = await db.select({ max: sql<number>`MAX(versionNumber)` }).from(noticeVersions).where(eq(noticeVersions.noticeId, input.id));
      await db.insert(noticeVersions).values({
        noticeId: input.id,
        versionNumber: (lastVersion?.max || 0) + 1,
        snapshotJson: existing,
        createdBy: ctx.user.id,
        changeDescription: "Admin update"
      });

      await db.update(notices).set(input.data).where(eq(notices.id, input.id));
      return { success: true };
    }),

  adminPublishNotice: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(notices).set({
        isPublished: true,
        publishedAt: new Date(),
        verificationStatus: "editor_reviewed"
      }).where(eq(notices.id, input.id));

      await db.insert(noticeReviewEvents).values({
        noticeId: input.id,
        reviewerId: ctx.user.id,
        action: "approved",
        notes: "Published by admin"
      });

      return { success: true };
    }),

  adminRetractNotice: adminProcedure
    .input(z.object({ id: z.number(), reason: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(notices).set({
        verificationStatus: "retracted",
        isPublished: false
      }).where(eq(notices.id, input.id));

      await db.insert(noticeReviewEvents).values({
        noticeId: input.id,
        reviewerId: ctx.user.id,
        action: "retracted",
        notes: input.reason
      });

      return { success: true };
    }),

  adminListNotices: adminProcedure.query(async () => {
    try {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(notices).orderBy(desc(notices.createdAt));
    } catch (err) {
      console.warn("[notices.adminListNotices] DB error:", (err as Error).message);
      return [];
    }
  }),
});
