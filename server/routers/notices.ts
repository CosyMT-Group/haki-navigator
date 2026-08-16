import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { notices, noticeSources, noticeReads, noticeSaves, noticeVersions, noticeReviewEvents, noticeSubscriptions, noticeTranslations } from "../../drizzle/schema";
import { eq, and, desc, count, sql, gte, or, like } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { publishCivicNotification } from "../_core/civicNotifications";

type NoticeBoardCategory = "notices" | "gazette" | "ministries" | "counties" | "agencies" | "state_corps";
type NoticeBoardStatus = "active" | "inactive" | "upcoming";

function classifyNoticeBoardCategory(notice: any): NoticeBoardCategory {
  const source = `${notice.sourceName || ""} ${notice.authorityType || ""}`.toLowerCase();
  const category = String(notice.category || "").toLowerCase();
  if (source.includes("ministry") || source.includes("department")) return "ministries";
  if (source.includes("county") || String(notice.county || "").toLowerCase().includes("county")) return "counties";
  if (source.includes("state corporation") || source.includes("state corp") || source.includes("parastatal")) return "state_corps";
  if (source.includes("authority") || source.includes("agency") || source.includes("judiciary") || source.includes("kra")) return "agencies";
  if (category.includes("gazette") || category.includes("policy") || category.includes("court")) return "gazette";
  return "notices";
}

function getNoticeBoardStatus(notice: any): NoticeBoardStatus {
  const now = Date.now();
  const publishedAt = new Date(notice.publishedAt || notice.publicationDate || notice.createdAt || now).getTime();
  const deadlineAt = notice.deadlineDate ? new Date(notice.deadlineDate).getTime() : null;
  if (publishedAt > now) return "upcoming";
  if (notice.isPublished === false || notice.supersededById || (deadlineAt !== null && deadlineAt < now)) return "inactive";
  return "active";
}

function withNoticeBoardMeta(notice: any) {
  return {
    ...notice,
    boardCategory: classifyNoticeBoardCategory(notice),
    boardStatus: getNoticeBoardStatus(notice),
  };
}

const supportedNoticeLocales = z.enum(["en", "sw", "fr", "so"]);
type NoticeLocale = z.infer<typeof supportedNoticeLocales>;

function applyNoticeTranslation(notice: any, translation: any, locale: NoticeLocale | undefined) {
  if (!translation || !locale || locale === "en") {
    return { ...notice, contentLocale: "en", translationStatus: "canonical" };
  }
  return {
    ...notice,
    title: translation.title || notice.title,
    headline: translation.headline || notice.headline,
    plainLanguageSummary: translation.plainLanguageSummary || notice.plainLanguageSummary,
    bodyHtml: translation.bodyHtml || notice.bodyHtml,
    whatChanged: translation.whatChanged || notice.whatChanged,
    whatToDoNext: translation.whatToDoNext || notice.whatToDoNext,
    contentLocale: translation.title || translation.headline || translation.plainLanguageSummary ? locale : "en",
    translationStatus: translation.translationStatus || "draft",
  };
}

async function getNoticeTranslations(db: any, noticeIds: number[], locale: NoticeLocale | undefined) {
  if (!locale || locale === "en" || noticeIds.length === 0) return new Map<number, any>();
  try {
    const rows = await db.select().from(noticeTranslations).where(and(eq(noticeTranslations.locale, locale), sql`${noticeTranslations.noticeId} IN (${sql.join(noticeIds.map((id) => sql`${id}`), sql`, `)})`));
    return new Map(rows.map((row: any) => [Number(row.noticeId), row]));
  } catch (error) {
    console.warn("[notices] translation table unavailable; serving canonical content:", (error as Error).message);
    return new Map<number, any>();
  }
}

function unavailable(message: string): never {
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message });
}

// This explicit projection matches the deployed Supabase table contract. Board
// presentation metadata remains derived from canonical notice/source values,
// rather than from absent denormalized columns or static fallback records.
const noticeQueryColumns = {
  id: notices.id,
  sourceId: notices.sourceId,
  title: notices.title,
  slug: notices.slug,
  category: notices.category,
  headline: notices.headline,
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
  supersededById: notices.supersededById,
  isPublished: notices.isPublished,
  publishedAt: notices.publishedAt,
  createdAt: notices.createdAt,
  updatedAt: notices.updatedAt,
};

export const noticesRouter = router({
  getHomeNotices: publicProcedure
    .input(z.object({ includeHistory: z.boolean().optional(), locale: supportedNoticeLocales.optional() }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) unavailable("Notices are temporarily unavailable");
      try {
        const includeHistory = input?.includeHistory === true;
        const locale = input?.locale;
        const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
        const conditions = includeHistory
          ? [eq(notices.isPublished, true)]
          : [eq(notices.isPublished, true), gte(notices.publishedAt, twelveHoursAgo)];
        
        const rows = await db.select(noticeQueryColumns).from(notices).where(and(...conditions)).orderBy(desc(notices.publishedAt)).limit(includeHistory ? 100 : 3);
        const translations = await getNoticeTranslations(db, rows.map((notice: any) => Number(notice.id)), locale);
        const localizedRows = rows.map((notice: any) => applyNoticeTranslation(notice, translations.get(Number(notice.id)), locale));
        
        const readSet = new Set<number>();
        const savedSet = new Set<number>();
        if (ctx.user) {
          const [readRows, savedRows] = await Promise.all([
            db.select({ noticeId: noticeReads.noticeId }).from(noticeReads).where(eq(noticeReads.userId, ctx.user.id)),
            db.select({ noticeId: noticeSaves.noticeId }).from(noticeSaves).where(eq(noticeSaves.userId, ctx.user.id)),
          ]);
          readRows.forEach((row: any) => readSet.add(row.noticeId));
          savedRows.forEach((row: any) => savedSet.add(row.noticeId));
        }
        return localizedRows.map((notice: any) => withNoticeBoardMeta({ ...notice, isRead: readSet.has(notice.id), isSaved: savedSet.has(notice.id) }));
      } catch (error) {
        console.warn("[notices.getHomeNotices] canonical DB error:", (error as Error).message);
        unavailable("Notices are temporarily unavailable");
      }
    }),

  getUnreadCount: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) return 0;
    const db = await getDb();
    if (!db) unavailable("Notices are temporarily unavailable");
    try {
      const [[published], [read]] = await Promise.all([
        db.select({ value: count() }).from(notices).where(eq(notices.isPublished, true)),
        db.select({ value: count() }).from(noticeReads).where(eq(noticeReads.userId, ctx.user.id)),
      ]);
      return Math.max(0, Number(published?.value || 0) - Number(read?.value || 0));
    } catch (error) {
      console.warn("[notices.getUnreadCount] canonical DB error:", (error as Error).message);
      unavailable("Notices are temporarily unavailable");
    }
  }),

  listNotices: publicProcedure
    .input(z.object({ 
      sourceId: z.number().optional(),
      category: z.string().optional(),
      locale: supportedNoticeLocales.optional(),
      search: z.string().optional(), 
      page: z.number().default(1), 
      limit: z.number().default(20) 
    }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) unavailable("Notices are temporarily unavailable");
      try {
        const locale = input.locale;
        const conditions: any[] = [eq(notices.isPublished, true)];
        if (input.sourceId) conditions.push(eq(notices.sourceId, input.sourceId));
        if (input.category && input.category !== "all") {
          const category = input.category.toLowerCase();
          if (category === "levy" || category === "tax") conditions.push(sql`(${notices.category} = 'levy' OR ${notices.category} = 'tax')`);
          else if (category === "regulation" || category === "business") conditions.push(sql`(${notices.category} = 'regulation' OR ${notices.category} = 'business')`);
          else if (category === "gazette" || category === "policy") conditions.push(sql`(${notices.category} = 'gazette' OR ${notices.category} = 'policy')`);
          else if (category === "court_order" || category === "court") conditions.push(sql`(${notices.category} = 'court_order' OR ${notices.category} = 'court')`);
          else conditions.push(eq(notices.category, input.category as any));
        }
        if (input.search?.trim()) {
          const term = `%${input.search.trim().toLowerCase()}%`;
          conditions.push(sql`(LOWER(${notices.title}) LIKE ${term} OR LOWER(${notices.headline}) LIKE ${term} OR LOWER(${notices.plainLanguageSummary}) LIKE ${term} OR LOWER(${notices.whatChanged}) LIKE ${term})`);
        }
        const [totalRows, rows] = await Promise.all([
          db.select({ value: count() }).from(notices).where(and(...conditions)),
          db.select({
            id: notices.id, sourceId: notices.sourceId, title: notices.title, slug: notices.slug, category: notices.category,
            headline: notices.headline, plainLanguageSummary: notices.plainLanguageSummary, bodyHtml: notices.bodyHtml,
            originalUrl: notices.originalUrl, publicationDate: notices.publicationDate, effectiveDate: notices.effectiveDate,
            deadlineDate: notices.deadlineDate, affectedGroups: notices.affectedGroups, whatChanged: notices.whatChanged,
            previousPosition: notices.previousPosition, whatToDoNext: notices.whatToDoNext, verificationStatus: notices.verificationStatus,
            supersededById: notices.supersededById, isPublished: notices.isPublished, publishedAt: notices.publishedAt,
            createdAt: notices.createdAt, updatedAt: notices.updatedAt, sourceName: noticeSources.shortName,
          }).from(notices).leftJoin(noticeSources, eq(notices.sourceId, noticeSources.id)).where(and(...conditions)).orderBy(desc(notices.publishedAt)).limit(input.limit).offset((input.page - 1) * input.limit),
        ]);
        const translations = await getNoticeTranslations(db, rows.map((row: any) => Number(row.id)), locale);
        const localizedRows = rows.map((row: any) => applyNoticeTranslation(row, translations.get(Number(row.id)), locale));
        const readSet = new Set<number>();
        const savedSet = new Set<number>();
        if (ctx.user) {
          const [readRows, savedRows] = await Promise.all([
            db.select({ noticeId: noticeReads.noticeId }).from(noticeReads).where(eq(noticeReads.userId, ctx.user.id)),
            db.select({ noticeId: noticeSaves.noticeId }).from(noticeSaves).where(eq(noticeSaves.userId, ctx.user.id)),
          ]);
          readRows.forEach((row: any) => readSet.add(row.noticeId));
          savedRows.forEach((row: any) => savedSet.add(row.noticeId));
        }
        return { items: localizedRows.map((row: any) => withNoticeBoardMeta({ ...row, isRead: readSet.has(row.id), isSaved: savedSet.has(row.id) })), total: Number(totalRows[0]?.value || 0) };
      } catch (error) {
        console.warn("[notices.listNotices] canonical DB error:", (error as Error).message);
        unavailable("Notices are temporarily unavailable");
      }
    }),

  getNotice: publicProcedure
    .input(z.object({ slug: z.string(), locale: supportedNoticeLocales.optional() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) unavailable("Notices are temporarily unavailable");
      try {
        const [notice] = await db.select(noticeQueryColumns).from(notices).where(eq(notices.slug, input.slug)).limit(1);
        if (!notice) throw new TRPCError({ code: "NOT_FOUND", message: "Notice not found" });
        const translations = await getNoticeTranslations(db, [Number(notice.id)], input.locale);
        const localizedNotice = applyNoticeTranslation(notice, translations.get(Number(notice.id)), input.locale);
        if (ctx.user) {
          const [read] = await db.select({ id: noticeReads.id }).from(noticeReads).where(and(eq(noticeReads.noticeId, notice.id), eq(noticeReads.userId, ctx.user.id))).limit(1);
          if (read) await db.update(noticeReads).set({ readAt: new Date() }).where(eq(noticeReads.id, read.id));
          else await db.insert(noticeReads).values({ noticeId: notice.id, userId: ctx.user.id, readAt: new Date() });
        }
        return localizedNotice;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.warn("[notices.getNotice] canonical DB error:", (error as Error).message);
        unavailable("Notices are temporarily unavailable");
      }
    }),

  markRead: publicProcedure.input(z.object({ noticeId: z.number() })).mutation(async ({ ctx, input }) => {
    if (!ctx.user) return { success: true };
    const db = await getDb();
    if (!db) unavailable("Notices are temporarily unavailable");
    const [existing] = await db.select({ id: noticeReads.id }).from(noticeReads).where(and(eq(noticeReads.noticeId, input.noticeId), eq(noticeReads.userId, ctx.user.id))).limit(1);
    if (existing) await db.update(noticeReads).set({ readAt: new Date() }).where(eq(noticeReads.id, existing.id));
    else await db.insert(noticeReads).values({ noticeId: input.noticeId, userId: ctx.user.id, readAt: new Date() });
    return { success: true };
  }),

  toggleSave: protectedProcedure.input(z.object({ noticeId: z.number() })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) unavailable("Notices are temporarily unavailable");
    const [existing] = await db.select().from(noticeSaves).where(and(eq(noticeSaves.noticeId, input.noticeId), eq(noticeSaves.userId, ctx.user.id))).limit(1);
    if (existing) {
      await db.delete(noticeSaves).where(eq(noticeSaves.id, existing.id));
      return { saved: false };
    }
    await db.insert(noticeSaves).values({ noticeId: input.noticeId, userId: ctx.user.id, savedAt: new Date() });
    return { saved: true };
  }),

  getSourceList: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) unavailable("Notice sources are temporarily unavailable");
    try {
      return await db.select().from(noticeSources).where(eq(noticeSources.isVerified, true));
    } catch (error) {
      console.warn("[notices.getSourceList] canonical DB error:", (error as Error).message);
      unavailable("Notice sources are temporarily unavailable");
    }
  }),

  subscribe: publicProcedure
    .input(z.object({
      email: z.string().email(),
      categories: z.array(z.string()),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable("Subscription service is temporarily unavailable");
      try {
        await db.insert(noticeSubscriptions).values({
          email: input.email,
          categoriesJson: input.categories,
          isActive: true,
        }).onDuplicateKeyUpdate({
          set: { categoriesJson: input.categories, isActive: true, updatedAt: new Date() }
        });
        return { success: true };
      } catch (error) {
        console.error("[notices.subscribe] error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Subscription failed" });
      }
    }),

  adminListNotices: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) unavailable("Notices are temporarily unavailable");
    return await db.select().from(notices).orderBy(desc(notices.createdAt));
  }),

  adminPublishNotice: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable("Notices are temporarily unavailable");
      await db.update(notices).set({ isPublished: true, publishedAt: new Date() }).where(eq(notices.id, input.id));
      return { success: true };
    }),

  adminRetractNotice: adminProcedure
    .input(z.object({ id: z.number(), reason: z.string().optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable("Notices are temporarily unavailable");
      await db.update(notices).set({ isPublished: false }).where(eq(notices.id, input.id));
      return { success: true };
    }),
});
