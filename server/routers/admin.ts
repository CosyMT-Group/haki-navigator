import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { journeyNodes, journeyTemplates, verificationRequests, feedback, activeJourneys, users } from "../../drizzle/schema";
import { eq, and, desc, asc, lt, gte, sql, isNull, or, inArray } from "drizzle-orm";

// ─── Staleness thresholds (days) ──────────────────────────────────────────────
export const STALENESS = {
  FRESH: 90,      // < 90 days  → green
  AGING: 180,     // 90–180 days → yellow
  STALE: 365,     // 180–365 days → orange
  CRITICAL: Infinity, // > 365 days → red
} as const;

export type StalenessLabel = "fresh" | "aging" | "stale" | "critical";

export function getStaleness(lastVerifiedAt: Date | null): StalenessLabel {
  if (!lastVerifiedAt) return "critical";
  const daysSince = Math.floor((Date.now() - new Date(lastVerifiedAt).getTime()) / (1000 * 60 * 60 * 24));
  if (daysSince < STALENESS.FRESH) return "fresh";
  if (daysSince < STALENESS.AGING) return "aging";
  if (daysSince < STALENESS.STALE) return "stale";
  return "critical";
}

export function getDaysSince(lastVerifiedAt: Date | null): number {
  if (!lastVerifiedAt) return 9999;
  return Math.floor((Date.now() - new Date(lastVerifiedAt).getTime()) / (1000 * 60 * 60 * 24));
}

// ─── Admin guard middleware ────────────────────────────────────────────────────
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
  }
  return next({ ctx });
});

// ─── Router ───────────────────────────────────────────────────────────────────
export const adminRouter = router({

  // ── Overview stats ──────────────────────────────────────────────────────────
  getStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [nodeRows, templateRows, openRequests, feedbackRows, journeyRows, userRows] = await Promise.all([
      db.select().from(journeyNodes),
      db.select().from(journeyTemplates).where(eq(journeyTemplates.isActive, true)),
      db.select().from(verificationRequests).where(
        inArray(verificationRequests.status, ["open", "in_review"])
      ),
      db.select().from(feedback).where(eq(feedback.status, "open")),
      db.select().from(activeJourneys).where(eq(activeJourneys.isActive, true)),
      db.select().from(users),
    ]);

    // Freshness breakdown
    const freshnessCounts = { fresh: 0, aging: 0, stale: 0, critical: 0 };
    for (const node of nodeRows) {
      const tier = getStaleness(node.lastVerifiedAt);
      freshnessCounts[tier]++;
    }

    return {
      totalNodes: nodeRows.length,
      totalTemplates: templateRows.length,
      openVerificationRequests: openRequests.length,
      openFeedback: feedbackRows.length,
      activeJourneys: journeyRows.length,
      totalUsers: userRows.length,
      freshnessCounts,
      stalenessScore: nodeRows.length > 0
        ? Math.round(((freshnessCounts.fresh + freshnessCounts.aging * 0.5) / nodeRows.length) * 100)
        : 100,
    };
  }),

  // ── All nodes with freshness metadata ───────────────────────────────────────
  listNodes: adminProcedure
    .input(z.object({
      domain: z.string().optional(),
      staleness: z.enum(["fresh", "aging", "stale", "critical", "all"]).default("all"),
      templateId: z.number().optional(),
      sortBy: z.enum(["lastVerifiedAt", "daysSince", "domain", "title", "stepNumber"]).default("lastVerifiedAt"),
      sortDir: z.enum(["asc", "desc"]).default("asc"),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Fetch all nodes with their template info
      const rows = await db
        .select({
          node: journeyNodes,
          template: {
            id: journeyTemplates.id,
            title: journeyTemplates.title,
            domain: journeyTemplates.domain,
            slug: journeyTemplates.slug,
          },
        })
        .from(journeyNodes)
        .leftJoin(journeyTemplates, eq(journeyNodes.templateId, journeyTemplates.id))
        .orderBy(asc(journeyNodes.lastVerifiedAt));

      // Fetch open verification requests for these nodes
      const openReqs = await db
        .select()
        .from(verificationRequests)
        .where(inArray(verificationRequests.status, ["open", "in_review"]));

      const reqByNodeId = new Map<number, typeof openReqs[0][]>();
      for (const req of openReqs) {
        if (req.nodeId) {
          if (!reqByNodeId.has(req.nodeId)) reqByNodeId.set(req.nodeId, []);
          reqByNodeId.get(req.nodeId)!.push(req);
        }
      }

      // Enrich with freshness data
      let enriched = rows.map(({ node, template }) => ({
        ...node,
        templateTitle: template?.title ?? "Unknown",
        templateDomain: template?.domain ?? "unknown",
        templateSlug: template?.slug ?? "",
        daysSince: getDaysSince(node.lastVerifiedAt),
        staleness: getStaleness(node.lastVerifiedAt),
        openRequests: reqByNodeId.get(node.id) ?? [],
        hasOpenRequest: (reqByNodeId.get(node.id)?.length ?? 0) > 0,
      }));

      // Filter by domain
      if (input.domain) {
        enriched = enriched.filter(n => n.templateDomain === input.domain);
      }

      // Filter by templateId
      if (input.templateId) {
        enriched = enriched.filter(n => n.templateId === input.templateId);
      }

      // Filter by staleness
      if (input.staleness !== "all") {
        enriched = enriched.filter(n => n.staleness === input.staleness);
      }

      // Search
      if (input.search) {
        const q = input.search.toLowerCase();
        enriched = enriched.filter(n =>
          n.title.toLowerCase().includes(q) ||
          n.institution.toLowerCase().includes(q) ||
          n.templateTitle.toLowerCase().includes(q)
        );
      }

      // Sort
      enriched.sort((a, b) => {
        let cmp = 0;
        if (input.sortBy === "lastVerifiedAt" || input.sortBy === "daysSince") {
          cmp = a.daysSince - b.daysSince;
        } else if (input.sortBy === "domain") {
          cmp = a.templateDomain.localeCompare(b.templateDomain);
        } else if (input.sortBy === "title") {
          cmp = a.title.localeCompare(b.title);
        } else if (input.sortBy === "stepNumber") {
          cmp = a.stepNumber - b.stepNumber;
        }
        return input.sortDir === "desc" ? -cmp : cmp;
      });

      return enriched;
    }),

  // ── All templates with freshness summary ────────────────────────────────────
  listTemplates: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const templates = await db
      .select()
      .from(journeyTemplates)
      .where(eq(journeyTemplates.isActive, true))
      .orderBy(asc(journeyTemplates.domain));

    const nodes = await db.select().from(journeyNodes);

    return templates.map(t => {
      const tNodes = nodes.filter(n => n.templateId === t.id);
      const freshnessCounts = { fresh: 0, aging: 0, stale: 0, critical: 0 };
      for (const n of tNodes) {
        freshnessCounts[getStaleness(n.lastVerifiedAt)]++;
      }
      const worstNode = tNodes.reduce<typeof tNodes[0] | null>((worst, n) => {
        if (!worst) return n;
        return getDaysSince(n.lastVerifiedAt) > getDaysSince(worst.lastVerifiedAt) ? n : worst;
      }, null);

      return {
        ...t,
        nodeCount: tNodes.length,
        freshnessCounts,
        worstDaysSince: worstNode ? getDaysSince(worstNode.lastVerifiedAt) : 0,
        worstStaleness: worstNode ? getStaleness(worstNode.lastVerifiedAt) : "fresh" as StalenessLabel,
      };
    });
  }),

  // ── Verification requests list ───────────────────────────────────────────────
  listRequests: adminProcedure
    .input(z.object({
      status: z.enum(["open", "in_review", "resolved", "dismissed", "all"]).default("open"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const rows = await db
        .select({
          req: verificationRequests,
          node: {
            id: journeyNodes.id,
            title: journeyNodes.title,
            stepNumber: journeyNodes.stepNumber,
            lastVerifiedAt: journeyNodes.lastVerifiedAt,
          },
          template: {
            id: journeyTemplates.id,
            title: journeyTemplates.title,
            domain: journeyTemplates.domain,
          },
          requester: {
            id: users.id,
            name: users.name,
          },
        })
        .from(verificationRequests)
        .leftJoin(journeyNodes, eq(verificationRequests.nodeId, journeyNodes.id))
        .leftJoin(journeyTemplates, eq(verificationRequests.templateId, journeyTemplates.id))
        .leftJoin(users, eq(verificationRequests.requestedBy, users.id))
        .orderBy(desc(verificationRequests.createdAt));

      const filtered = input.status === "all"
        ? rows
        : rows.filter(r => r.req.status === input.status);

      return filtered.map(r => ({
        ...r.req,
        node: r.node,
        template: r.template,
        requester: r.requester,
      }));
    }),

  // ── Create a verification request ───────────────────────────────────────────
  createRequest: adminProcedure
    .input(z.object({
      nodeId: z.number().optional(),
      templateId: z.number().optional(),
      priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
      notes: z.string().min(1).max(1000),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(verificationRequests).values({
        nodeId: input.nodeId ?? null,
        templateId: input.templateId ?? null,
        requestedBy: ctx.user.id,
        priority: input.priority,
        notes: input.notes,
        status: "open",
      });

      return { success: true };
    }),

  // ── Resolve / dismiss a verification request ────────────────────────────────
  resolveRequest: adminProcedure
    .input(z.object({
      requestId: z.number(),
      status: z.enum(["resolved", "dismissed"]),
      resolvedNotes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db
        .update(verificationRequests)
        .set({
          status: input.status,
          resolvedNotes: input.resolvedNotes ?? null,
          resolvedAt: new Date(),
        })
        .where(eq(verificationRequests.id, input.requestId));

      return { success: true };
    }),

  // ── Mark a node as re-verified (update lastVerifiedAt) ──────────────────────
  markNodeVerified: adminProcedure
    .input(z.object({
      nodeId: z.number(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db
        .update(journeyNodes)
        .set({ lastVerifiedAt: new Date() })
        .where(eq(journeyNodes.id, input.nodeId));

      // Auto-resolve any open requests for this node
      await db
        .update(verificationRequests)
        .set({
          status: "resolved",
          resolvedNotes: input.notes ?? "Marked as verified by admin.",
          resolvedAt: new Date(),
        })
        .where(
          and(
            eq(verificationRequests.nodeId, input.nodeId),
            inArray(verificationRequests.status, ["open", "in_review"])
          )
        );

      return { success: true };
    }),

  // ── Bulk mark nodes verified ─────────────────────────────────────────────────
  bulkMarkVerified: adminProcedure
    .input(z.object({ nodeIds: z.array(z.number()).min(1).max(100) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db
        .update(journeyNodes)
        .set({ lastVerifiedAt: new Date() })
        .where(inArray(journeyNodes.id, input.nodeIds));

      // Auto-resolve open requests
      await db
        .update(verificationRequests)
        .set({
          status: "resolved",
          resolvedNotes: "Bulk verified by admin.",
          resolvedAt: new Date(),
        })
        .where(
          and(
            inArray(verificationRequests.nodeId, input.nodeIds),
            inArray(verificationRequests.status, ["open", "in_review"])
          )
        );

      return { success: true, count: input.nodeIds.length };
    }),

  // ── Open feedback list (for admin review) ───────────────────────────────────
  listFeedback: adminProcedure
    .input(z.object({
      status: z.enum(["open", "reviewed", "resolved", "all"]).default("open"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const rows = await db
        .select({
          fb: feedback,
          node: {
            id: journeyNodes.id,
            title: journeyNodes.title,
          },
        })
        .from(feedback)
        .leftJoin(journeyNodes, eq(feedback.nodeId, journeyNodes.id))
        .orderBy(desc(feedback.createdAt));

      const filtered = input.status === "all"
        ? rows
        : rows.filter(r => r.fb.status === input.status);

      return filtered.map(r => ({ ...r.fb, node: r.node }));
    }),

  // ── Update feedback status ───────────────────────────────────────────────────
  updateFeedbackStatus: adminProcedure
    .input(z.object({
      feedbackId: z.number(),
      status: z.enum(["reviewed", "resolved"]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db
        .update(feedback)
        .set({ status: input.status })
        .where(eq(feedback.id, input.feedbackId));

      return { success: true };
    }),
});
