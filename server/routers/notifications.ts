import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { businessAnnouncements, businessProfiles, organizationAnnouncementEvents, platformNotifications } from "../../drizzle/schema";
import { dispatchRealtimeNotification } from "../_core/realtimeNotifications";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";

export interface NotificationItem {
  id: number;
  userId: number;
  category: "general" | "business";
  notificationType: string;
  title: string;
  body: string;
  isRead: boolean;
  isArchived?: boolean;
  entityType?: string | null;
  entityId?: string | null;
  actionUrl?: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
  updatedAt: string;
}

const notificationInput = z.object({
  category: z.enum(["general", "business"]).default("general"),
  notificationType: z.string().default("alert"),
  title: z.string().min(1),
  body: z.string().min(1),
  actionUrl: z.string().optional(),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
});

async function requireDatabase() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Notifications are temporarily unavailable" });
  return db;
}

function toNotificationItem(row: typeof platformNotifications.$inferSelect): NotificationItem {
  return {
    id: row.id,
    userId: row.userId,
    category: row.category === "business" ? "business" : "general",
    notificationType: row.notificationType,
    title: row.title,
    body: row.body,
    isRead: row.isRead,
    isArchived: row.isArchived,
    entityType: row.entityType,
    entityId: row.entityId,
    actionUrl: row.actionUrl,
    priority: ["low", "normal", "high", "urgent"].includes(row.priority) ? row.priority as NotificationItem["priority"] : "normal",
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function getAnnouncementDetail(id: number) {
  const db = await requireDatabase();
  const [announcement] = await db.select().from(businessAnnouncements).where(eq(businessAnnouncements.id, id)).limit(1);
  if (!announcement) throw new TRPCError({ code: "NOT_FOUND", message: "Organization announcement not found" });
  const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, announcement.businessProfileId)).limit(1);
  if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Organization profile not found" });
  return {
    id: announcement.id,
    businessProfileId: announcement.businessProfileId,
    businessName: profile.name,
    businessLogoUrl: profile.logoUrl ?? announcement.businessLogoUrl ?? "",
    isVerified: profile.verificationStatus === "verified" || profile.claimStatus === "verified" || announcement.isVerified,
    primaryColor: profile.primaryColor ?? undefined,
    secondaryColor: profile.secondaryColor ?? undefined,
    accentColor: profile.accentColor ?? undefined,
    coverImageUrl: profile.coverImageUrl ?? announcement.imageUrl ?? undefined,
    industry: profile.industry ?? profile.category ?? undefined,
    profileSlug: profile.slug,
    title: announcement.title,
    category: announcement.category,
    summary: announcement.summary,
    content: announcement.content,
    imageUrl: announcement.imageUrl ?? undefined,
    attachments: Array.isArray(announcement.attachments) ? announcement.attachments : [],
    websiteUrl: profile.websiteUrl ?? announcement.websiteUrl ?? "",
    contactEmail: profile.contactEmail ?? announcement.contactEmail ?? "",
    contactPhone: profile.contactPhone ?? announcement.contactPhone ?? "",
    county: profile.county ?? "",
    physicalAddress: profile.physicalAddress ?? "",
    deliveryCount: announcement.deliveryCount,
    viewsCount: announcement.viewsCount,
    uniqueViewersCount: announcement.uniqueViewersCount,
    readCompletionCount: announcement.readCompletionCount,
    clickThroughCount: announcement.clickThroughCount,
    totalTimeSpentSeconds: announcement.totalTimeSpentSeconds,
    returningViewsCount: announcement.returningViewsCount,
    publishedAt: announcement.publishedAt.toISOString(),
  };
}

export const notificationsRouter = router({
  getUnreadCounts: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) return { general: 0, business: 0, total: 0 };
    const db = await requireDatabase();
    const rows = await db.select().from(platformNotifications).where(eq(platformNotifications.userId, ctx.user.id));
    const general = rows.filter((row) => row.category === "general" && !row.isRead && !row.isArchived).length;
    const business = rows.filter((row) => row.category === "business" && !row.isRead && !row.isArchived).length;
    return { general, business, total: general + business };
  }),

  listNotifications: publicProcedure
    .input(z.object({ category: z.enum(["all", "general", "business"]).default("all"), isRead: z.boolean().optional(), limit: z.number().min(1).max(100).default(50) }).optional())
    .query(async ({ input, ctx }) => {
      if (!ctx.user) return [];
      const db = await requireDatabase();
      const rows = await db.select().from(platformNotifications).where(eq(platformNotifications.userId, ctx.user.id)).orderBy(desc(platformNotifications.createdAt));
      return rows
        .filter((row) => (input?.category ?? "all") === "all" || row.category === input?.category)
        .filter((row) => input?.isRead === undefined || row.isRead === input.isRead)
        .slice(0, input?.limit ?? 50)
        .map(toNotificationItem);
    }),

  markRead: publicProcedure
    .input(z.object({ id: z.number().optional(), category: z.enum(["all", "general", "business"]).optional() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) return { success: true };
      const db = await requireDatabase();
      if (input.id) {
        await db.update(platformNotifications).set({ isRead: true, updatedAt: new Date() }).where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, ctx.user.id)));
      } else if (input.category && input.category !== "all") {
        await db.update(platformNotifications).set({ isRead: true, updatedAt: new Date() }).where(and(eq(platformNotifications.category, input.category), eq(platformNotifications.userId, ctx.user.id)));
      } else {
        await db.update(platformNotifications).set({ isRead: true, updatedAt: new Date() }).where(eq(platformNotifications.userId, ctx.user.id));
      }
      return { success: true };
    }),

  markUnread: publicProcedure.input(z.object({ id: z.number() })).mutation(async ({ input, ctx }) => {
    if (!ctx.user) return { success: true };
    const db = await requireDatabase();
    await db.update(platformNotifications).set({ isRead: false, updatedAt: new Date() }).where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, ctx.user.id)));
    return { success: true };
  }),

  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(async ({ input, ctx }) => {
    if (!ctx.user) return { success: true };
    const db = await requireDatabase();
    const [item] = await db.select().from(platformNotifications).where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, ctx.user.id))).limit(1);
    if (!item) return { success: true };
    if (item.category === "business") throw new TRPCError({ code: "FORBIDDEN", message: "Official organization communications cannot be deleted" });
    await db.delete(platformNotifications).where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, ctx.user.id)));
    return { success: true };
  }),

  archive: publicProcedure.input(z.object({ id: z.number() })).mutation(async ({ input, ctx }) => {
    if (!ctx.user) return { success: true };
    const db = await requireDatabase();
    await db.update(platformNotifications).set({ isArchived: true, updatedAt: new Date() }).where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, ctx.user.id)));
    return { success: true };
  }),

  getAnnouncementDetails: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => getAnnouncementDetail(input.id)),

  trackAnnouncementEvent: publicProcedure
    .input(z.object({ announcementId: z.number(), eventType: z.enum(["view", "read_completion", "click_through", "time_spent"]), durationSeconds: z.number().optional(), sessionToken: z.string().max(128).optional() }))
    .mutation(async ({ input, ctx }) => {
      const db = await requireDatabase();
      const [announcement] = await db.select({ businessProfileId: businessAnnouncements.businessProfileId }).from(businessAnnouncements).where(eq(businessAnnouncements.id, input.announcementId)).limit(1);
      if (!announcement) throw new TRPCError({ code: "NOT_FOUND", message: "Organization announcement not found" });
      await db.insert(organizationAnnouncementEvents).values({ announcementId: input.announcementId, businessProfileId: announcement.businessProfileId, eventType: input.eventType, durationSeconds: input.durationSeconds ?? null, userId: ctx.user?.id ?? null, sessionToken: input.sessionToken ?? null });
      return { success: true, persistence: "durable" as const };
    }),

  getOrganizationAnalytics: publicProcedure
    .input(z.object({ businessProfileId: z.number().optional() }).optional())
    .query(async ({ input }) => {
      const db = await requireDatabase();
      const announcements = input?.businessProfileId
        ? await db.select().from(businessAnnouncements).where(eq(businessAnnouncements.businessProfileId, input.businessProfileId))
        : await db.select().from(businessAnnouncements);
      const announcementIds = new Set(announcements.map((item) => item.id));
      const allEvents = input?.businessProfileId
        ? await db.select({ announcementId: organizationAnnouncementEvents.announcementId, eventType: organizationAnnouncementEvents.eventType, durationSeconds: organizationAnnouncementEvents.durationSeconds, userId: organizationAnnouncementEvents.userId, sessionToken: organizationAnnouncementEvents.sessionToken }).from(organizationAnnouncementEvents).where(eq(organizationAnnouncementEvents.businessProfileId, input.businessProfileId))
        : await db.select({ announcementId: organizationAnnouncementEvents.announcementId, eventType: organizationAnnouncementEvents.eventType, durationSeconds: organizationAnnouncementEvents.durationSeconds, userId: organizationAnnouncementEvents.userId, sessionToken: organizationAnnouncementEvents.sessionToken }).from(organizationAnnouncementEvents);
      const events = allEvents.filter((event) => announcementIds.has(event.announcementId));
      const totalViews = events.filter((event) => event.eventType === "view").length;
      const totalReadCompletions = events.filter((event) => event.eventType === "read_completion").length;
      const totalClickThroughs = events.filter((event) => event.eventType === "click_through").length;
      const totalTimeSpentSeconds = events.reduce((sum, event) => sum + (event.eventType === "time_spent" ? event.durationSeconds ?? 0 : 0), 0);
      const viewers = new Map<string, number>();
      events.filter((event) => event.eventType === "view").forEach((event) => {
        const key = event.userId ? `user:${event.userId}` : event.sessionToken ? `session:${event.sessionToken}` : null;
        if (key) viewers.set(key, (viewers.get(key) ?? 0) + 1);
      });
      const derivedAnnouncements = announcements.map((announcement) => {
        const announcementEvents = events.filter((event) => event.announcementId === announcement.id);
        const viewsCount = announcementEvents.filter((event) => event.eventType === "view").length;
        const readCompletionCount = announcementEvents.filter((event) => event.eventType === "read_completion").length;
        const clickThroughCount = announcementEvents.filter((event) => event.eventType === "click_through").length;
        return { ...announcement, deliveryCount: 0, viewsCount, uniqueViewersCount: new Set(announcementEvents.filter((event) => event.eventType === "view").map((event) => event.userId ? `user:${event.userId}` : event.sessionToken ? `session:${event.sessionToken}` : null).filter(Boolean)).size, readCompletionCount, clickThroughCount, totalTimeSpentSeconds: announcementEvents.reduce((sum, event) => sum + (event.eventType === "time_spent" ? event.durationSeconds ?? 0 : 0), 0), returningViewsCount: 0, ctr: viewsCount ? ((clickThroughCount / viewsCount) * 100).toFixed(1) : "0.0", readRate: viewsCount ? ((readCompletionCount / viewsCount) * 100).toFixed(1) : "0.0", engagementRate: announcementEvents.length ? ((viewsCount / announcementEvents.length) * 100).toFixed(1) : "0.0" };
      });
      const byCtr = [...derivedAnnouncements].sort((a, b) => Number(b.ctr) - Number(a.ctr));
      const ctr = totalViews ? ((totalClickThroughs / totalViews) * 100).toFixed(1) : "0.0";
      return { analyticsDataStatus: events.length ? "recorded" : "no_recorded_events", analyticsDataSource: "organization_announcement_events", recordedEventCount: events.length, analyticsPersistence: "durable" as const, totalAnnouncements: announcements.length, totalRecipients: 0, totalViews, uniqueViewers: viewers.size, totalReadCompletions, totalClickThroughs, engagementRate: events.length ? ((totalViews / events.length) * 100).toFixed(1) : "0.0", readCompletionRate: totalViews ? ((totalReadCompletions / totalViews) * 100).toFixed(1) : "0.0", websiteConversionRate: ctr, ctr, avgTimeSpentSeconds: totalViews ? Math.round(totalTimeSpentSeconds / totalViews) : 0, totalReturningViews: [...viewers.values()].filter((count) => count > 1).length, mostSuccessful: byCtr.slice(0, 3), leastEngaged: byCtr.slice(-2).reverse(), engagementTrends: [{ month: "Current", recipients: 0, views: totalViews, clickThroughs: totalClickThroughs, ctr }], announcements: derivedAnnouncements };
    }),

  addNotification: protectedProcedure.input(notificationInput).mutation(async ({ input, ctx }) => {
    const db = await requireDatabase();
    const [created] = await db.insert(platformNotifications).values({ userId: ctx.user.id, category: input.category, notificationType: input.notificationType, title: input.title, body: input.body, isRead: false, isArchived: false, actionUrl: input.actionUrl ?? null, entityType: input.entityType ?? null, entityId: input.entityId ?? null, priority: input.priority }).returning();
    const item = toNotificationItem(created);
    dispatchRealtimeNotification({ ...item, isArchived: item.isArchived ?? false, createdAt: new Date(item.createdAt), updatedAt: new Date(item.updatedAt) });
    return item;
  }),
});
