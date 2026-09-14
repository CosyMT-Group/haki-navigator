import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { businessEvents, businessProfiles } from "../../drizzle/schema";
import { eq, and, asc, desc, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { requireOrgAccess } from "../_core/orgAccess";

// Organization-submitted real events (summits, exhibitions, trade fairs)
// for the Opportunities section. Authorization for submit/listMySubmissions
// mirrors businesses.ts's publishAnnouncement exactly (isOwner || isAdmin
// || isMember via requireOrgAccess) -- no new auth pattern invented here.
// Public listings only ever show moderationStatus="approved" rows: a
// submitted event is genuinely invisible until an admin approves it, real
// pre-publish moderation rather than businessAnnouncements' auto-publish.

const EVENT_TYPES = ["summit", "exhibition", "conference", "trade_fair", "workshop", "other"] as const;

const submitInput = z.object({
  businessProfileId: z.number().int(),
  title: z.string().trim().min(1).max(512),
  description: z.string().trim().optional(),
  eventType: z.enum(EVENT_TYPES).default("summit"),
  scheduledStart: z.coerce.date(),
  scheduledEnd: z.coerce.date().optional(),
  venueName: z.string().trim().max(255).optional(),
  venueAddress: z.string().trim().optional(),
  county: z.string().trim().max(128).optional(),
  isVirtual: z.boolean().default(false),
  virtualLink: z.string().url().optional(),
  registrationUrl: z.string().url().optional(),
  registrationOpensAt: z.coerce.date().optional(),
  registrationClosesAt: z.coerce.date().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().max(64).optional(),
});

async function authorizeOrgAction(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, userId: number, userRole: string | undefined, businessProfileId: number) {
  const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, businessProfileId)).limit(1);
  if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Business profile not found." });

  const isOwner = profile.claimedByUserId === userId;
  const isAdmin = userRole === "admin";
  let isMember = false;
  if (!isOwner && !isAdmin && profile.organizationId) {
    const access = await requireOrgAccess(db, userId, profile.organizationId, "editor").catch(() => null);
    isMember = access !== null;
  }
  if (!isOwner && !isAdmin && !isMember) {
    throw new TRPCError({ code: "FORBIDDEN", message: "You do not have publishing access to this business profile." });
  }
  return profile;
}

export const businessEventsRouter = router({
  list: publicProcedure
    .input(z.object({
      county: z.string().optional(),
      eventType: z.enum(EVENT_TYPES).optional(),
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { items: [], total: 0 };

      const rows = await db
        .select()
        .from(businessEvents)
        .where(
          and(
            eq(businessEvents.moderationStatus, "approved"),
            eq(businessEvents.isActive, true),
            inArray(businessEvents.status, ["upcoming", "ongoing"]),
            input.county ? eq(businessEvents.county, input.county) : undefined,
            input.eventType ? eq(businessEvents.eventType, input.eventType) : undefined,
          )
        )
        .orderBy(asc(businessEvents.scheduledStart))
        .limit(input.limit)
        .offset(input.offset);

      if (rows.length === 0) return { items: [], total: 0 };

      const profileIds = Array.from(new Set<number>(rows.map((r) => r.businessProfileId)));
      const profiles = await db
        .select({ id: businessProfiles.id, name: businessProfiles.name, slug: businessProfiles.slug })
        .from(businessProfiles)
        .where(inArray(businessProfiles.id, profileIds));
      const profileById = new Map<number, { id: number; name: string; slug: string }>(profiles.map((p) => [p.id, p]));

      const items = rows.map((r) => ({
        ...r,
        organizationName: profileById.get(r.businessProfileId)?.name ?? "Unknown organization",
        organizationSlug: profileById.get(r.businessProfileId)?.slug ?? null,
      }));

      return { items, total: items.length };
    }),

  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [item] = await db
        .select()
        .from(businessEvents)
        .where(and(eq(businessEvents.id, input.id), eq(businessEvents.moderationStatus, "approved"), eq(businessEvents.isActive, true)))
        .limit(1);
      if (!item) return null;
      const [profile] = await db.select({ id: businessProfiles.id, name: businessProfiles.name, slug: businessProfiles.slug }).from(businessProfiles).where(eq(businessProfiles.id, item.businessProfileId)).limit(1);
      return { ...item, organizationName: profile?.name ?? "Unknown organization", organizationSlug: profile?.slug ?? null };
    }),

  submit: protectedProcedure
    .input(submitInput)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const profile = await authorizeOrgAction(db, ctx.user.id, ctx.user.role, input.businessProfileId);

      const [created] = await db.insert(businessEvents).values({
        businessProfileId: profile.id,
        submittedByUserId: ctx.user.id,
        title: input.title,
        description: input.description ?? null,
        eventType: input.eventType,
        scheduledStart: input.scheduledStart,
        scheduledEnd: input.scheduledEnd ?? null,
        venueName: input.venueName ?? null,
        venueAddress: input.venueAddress ?? null,
        county: input.county ?? null,
        isVirtual: input.isVirtual,
        virtualLink: input.virtualLink ?? null,
        registrationUrl: input.registrationUrl ?? null,
        registrationOpensAt: input.registrationOpensAt ?? null,
        registrationClosesAt: input.registrationClosesAt ?? null,
        contactEmail: input.contactEmail ?? profile.contactEmail ?? null,
        contactPhone: input.contactPhone ?? profile.contactPhone ?? null,
        moderationStatus: "pending",
      }).returning();

      return created;
    }),

  listMySubmissions: protectedProcedure
    .input(z.object({ businessProfileId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];
      await authorizeOrgAction(db, ctx.user.id, ctx.user.role, input.businessProfileId);
      return db
        .select()
        .from(businessEvents)
        .where(eq(businessEvents.businessProfileId, input.businessProfileId))
        .orderBy(desc(businessEvents.createdAt));
    }),

  adminListPending: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db
      .select()
      .from(businessEvents)
      .where(eq(businessEvents.moderationStatus, "pending"))
      .orderBy(asc(businessEvents.createdAt));

    if (rows.length === 0) return [];
    const profileIds = Array.from(new Set<number>(rows.map((r) => r.businessProfileId)));
    const profiles = await db
      .select({ id: businessProfiles.id, name: businessProfiles.name, slug: businessProfiles.slug })
      .from(businessProfiles)
      .where(inArray(businessProfiles.id, profileIds));
    const profileById = new Map<number, { id: number; name: string; slug: string }>(profiles.map((p) => [p.id, p]));
    return rows.map((r) => ({
      ...r,
      organizationName: profileById.get(r.businessProfileId)?.name ?? "Unknown organization",
      organizationSlug: profileById.get(r.businessProfileId)?.slug ?? null,
    }));
  }),

  adminModerate: adminProcedure
    .input(z.object({
      id: z.number().int(),
      decision: z.enum(["approved", "rejected"]),
      notes: z.string().trim().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [updated] = await db.update(businessEvents).set({
        moderationStatus: input.decision,
        moderatedByUserId: ctx.user.id,
        moderationNotes: input.notes ?? null,
        updatedAt: new Date(),
      }).where(eq(businessEvents.id, input.id)).returning();

      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found." });
      return updated;
    }),
});
