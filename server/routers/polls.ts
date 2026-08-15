import { createHash } from "crypto";
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { invokeLLM } from "../_core/llm";
import { publishCivicNotification } from "../_core/civicNotifications";
import { getDb } from "../db";
import { civicPollAggregates, civicPollNotificationSubscriptions, civicPollReceipts, civicPollResponses, civicPolls, cipeIdentityVerifications } from "../../drizzle/schema";

function unavailable(): never {
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Civic polls are temporarily unavailable" });
}

function mapPoll(row: any) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    organization: { name: row.organizationName, verified: row.isIssuerVerified, type: row.organizationType, logoBadge: row.logoUrl ?? undefined },
    whyItMatters: row.whyItMatters,
    essentialBackground: row.essentialBackground,
    policyComparison: row.policyComparison ?? undefined,
    estimatedTimeSeconds: row.estimatedTimeSeconds,
    closingDate: row.closingDate?.toISOString?.() ?? null,
    timezone: row.timezone,
    totalResponses: row.totalResponses,
    category: row.category,
    jurisdiction: row.jurisdiction,
    county: row.county ?? undefined,
    pollType: row.pollType,
    question: row.question,
    options: Array.isArray(row.optionsJson) ? row.optionsJson : [],
    scenarios: Array.isArray(row.scenariosJson) ? row.scenariosJson : [],
    budgetCategories: Array.isArray(row.budgetCategoriesJson) ? row.budgetCategoriesJson : [],
    influenceReasons: Array.isArray(row.influenceReasonsJson) ? row.influenceReasonsJson : [],
    relatedConsultationSlug: row.relatedConsultationSlug ?? undefined,
    relatedJourneySlug: row.relatedJourneySlug ?? undefined,
    relatedLawUrl: row.relatedLawUrl ?? undefined,
    status: row.status,
    isDemo: row.isDemo,
    verificationStatus: row.verificationStatus,
    sourceUrl: row.sourceUrl ?? undefined,
  };
}

async function findPoll(db: any, identifier: string | number) {
  const id = typeof identifier === "number" ? identifier : Number(identifier);
  if (Number.isInteger(id) && id > 0) {
    const [byId] = await db.select().from(civicPolls).where(eq(civicPolls.id, id)).limit(1);
    if (byId) return byId;
  }
  if (typeof identifier === "string") {
    const [bySlug] = await db.select().from(civicPolls).where(eq(civicPolls.slug, identifier)).limit(1);
    return bySlug ?? null;
  }
  return null;
}

export const pollsRouter = router({
  listPolls: publicProcedure
    .input(z.object({ category: z.string().optional(), jurisdiction: z.string().optional(), status: z.string().optional(), search: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      try {
        const conditions: any[] = [];
        if (input?.category && input.category !== "all") conditions.push(eq(civicPolls.category, input.category));
        if (input?.jurisdiction && input.jurisdiction !== "all") conditions.push(eq(civicPolls.jurisdiction, input.jurisdiction));
        if (input?.status && input.status !== "all") conditions.push(eq(civicPolls.status, input.status));
        if (input?.search?.trim()) {
          const term = `%${input.search.trim()}%`;
          conditions.push(or(like(civicPolls.title, term), like(civicPolls.whyItMatters, term), like(civicPolls.organizationName, term)) as any);
        }
        const rows = await db.select().from(civicPolls).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(civicPolls.createdAt));
        return rows.map(mapPoll);
      } catch (error) {
        console.warn("[polls.listPolls] canonical DB error:", (error as Error).message);
        unavailable();
      }
    }),

  getPollBySlug: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) unavailable();
    try {
      const poll = await findPoll(db, input.slug);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Civic poll not found" });
      return mapPoll(poll);
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.warn("[polls.getPollBySlug] canonical DB error:", (error as Error).message);
      unavailable();
    }
  }),

  submitResponse: publicProcedure
    .input(z.object({ pollId: z.union([z.string(), z.number()]), voteId: z.string().min(1), selectedReasons: z.array(z.string()).max(3, "Select up to 3 primary reasons"), comment: z.string().max(500).optional(), county: z.string().optional(), enableNotifications: z.boolean().optional(), verificationToken: z.string().optional(), verificationId: z.number().optional() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) unavailable();
      try {
        const poll = await findPoll(db, input.pollId);
        if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Civic poll not found" });
        if (poll.status !== "active" && poll.status !== "closing_soon") throw new TRPCError({ code: "BAD_REQUEST", message: "This civic poll is not accepting responses" });
        if (poll.closingDate && poll.closingDate.getTime() < Date.now()) throw new TRPCError({ code: "BAD_REQUEST", message: "This civic poll is closed" });

        let verification: any = null;
        if (input.verificationToken) {
          [verification] = await db.select().from(cipeIdentityVerifications).where(eq(cipeIdentityVerifications.verificationToken, input.verificationToken)).limit(1);
        } else if (input.verificationId) {
          [verification] = await db.select().from(cipeIdentityVerifications).where(eq(cipeIdentityVerifications.id, input.verificationId)).limit(1);
        }
        const isVerified = verification?.status === "verified";
        const identityHash = isVerified ? createHash("sha256").update(`${verification.id}:${poll.id}`).digest("hex") : null;
        if (identityHash) {
          const [duplicate] = await db.select({ id: civicPollResponses.id }).from(civicPollResponses).where(and(eq(civicPollResponses.pollId, poll.id), eq(civicPollResponses.identityHash, identityHash))).limit(1);
          if (duplicate) throw new TRPCError({ code: "BAD_REQUEST", message: "This verified identity has already responded to this poll" });
        }

        const result = await db.transaction(async (tx: any) => {
          const [response] = await tx.insert(civicPollResponses).values({ pollId: poll.id, respondentId: ctx.user?.id ?? null, voteId: input.voteId, selectedReasonsJson: input.selectedReasons, comment: input.comment ?? null, county: input.county ?? null, enableNotifications: input.enableNotifications ?? false, consentGiven: true, isAnonymous: !ctx.user, verificationId: isVerified ? verification.id : null, identityHash, submittedAt: new Date() }).returning();
          const receiptCode = `HAKI-POLL-${nanoid(8).toUpperCase()}`;
          await tx.insert(civicPollReceipts).values({ responseId: response.id, receiptCode, issuedAt: new Date() });
          if (input.enableNotifications) {
            const [existingSubscription] = await tx.select({ id: civicPollNotificationSubscriptions.id }).from(civicPollNotificationSubscriptions).where(and(eq(civicPollNotificationSubscriptions.pollId, poll.id), ctx.user ? eq(civicPollNotificationSubscriptions.userId, ctx.user.id) : eq(civicPollNotificationSubscriptions.sessionToken, input.verificationToken ?? ""))).limit(1);
            if (!existingSubscription) await tx.insert(civicPollNotificationSubscriptions).values({ pollId: poll.id, userId: ctx.user?.id ?? null, sessionToken: ctx.user ? null : (input.verificationToken ?? null), createdAt: new Date() });
          }
          const [countRow] = await tx.select({ total: sql<number>`COUNT(*)` }).from(civicPollResponses).where(eq(civicPollResponses.pollId, poll.id));
          const total = Number(countRow?.total ?? 0);
          await tx.update(civicPolls).set({ totalResponses: total, updatedAt: new Date() }).where(eq(civicPolls.id, poll.id));
          return { receiptCode, totalResponsesNow: total };
        });
        if (ctx.user) await publishCivicNotification({ userId: ctx.user.id, notificationType: "poll_response_receipt", title: "Your poll response was received", body: `Your response to “${poll.title}” has been recorded.`, entityType: "civic_poll", entityId: String(poll.id) });
        return { success: true, receiptId: result.receiptCode, message: "Your response has been recorded.", totalResponsesNow: result.totalResponsesNow, dataStatus: "canonical" as const };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.warn("[polls.submitResponse] canonical DB error:", (error as Error).message);
        unavailable();
      }
    }),

  getPollAnalytics: publicProcedure.input(z.object({ pollId: z.union([z.string(), z.number()]) })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) unavailable();
    try {
      const poll = await findPoll(db, input.pollId);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Civic poll not found" });
      const [aggregate] = await db.select().from(civicPollAggregates).where(and(eq(civicPollAggregates.pollId, poll.id), eq(civicPollAggregates.isPublished, true))).orderBy(desc(civicPollAggregates.generatedAt)).limit(1);
      if (!aggregate) return { pollId: poll.id, available: false, totalResponses: 0, distribution: [], topDrivers: [], regionalBreakdown: [], aiThemes: [], lastUpdated: null };
      return { pollId: poll.id, available: true, totalResponses: aggregate.totalResponses, distribution: Array.isArray(aggregate.distributionJson) ? aggregate.distributionJson : [], topDrivers: Array.isArray(aggregate.topDriversJson) ? aggregate.topDriversJson : [], regionalBreakdown: Array.isArray(aggregate.regionalBreakdownJson) ? aggregate.regionalBreakdownJson : [], aiThemes: Array.isArray(aggregate.aiThemesJson) ? aggregate.aiThemesJson : [], lastUpdated: aggregate.generatedAt.toISOString() };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.warn("[polls.getPollAnalytics] canonical DB error:", (error as Error).message);
      unavailable();
    }
  }),

  askPollHaki: publicProcedure.input(z.object({ pollId: z.union([z.string(), z.number()]), question: z.string().min(1).max(1000) })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) unavailable();
    const poll = await findPoll(db, input.pollId);
    if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Civic poll not found" });
    try {
      const response = await invokeLLM({ messages: [{ role: "system", content: "Give neutral, concise civic information only from the provided verified poll record. Do not invent facts, sources, dates, or policy details." }, { role: "user", content: `Title: ${poll.title}\nIssuer: ${poll.organizationName}\nBackground: ${poll.essentialBackground}\nOfficial source: ${poll.sourceUrl ?? "Not provided"}\nQuestion: ${input.question}` }] });
      return { answer: response, sources: poll.sourceUrl ? [poll.sourceUrl] : [] };
    } catch (error) {
      console.warn("[polls.askPollHaki] assistant unavailable:", (error as Error).message);
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Poll guidance is temporarily unavailable" });
    }
  }),

  generateDecisionBriefing: publicProcedure.input(z.object({ pollId: z.union([z.string(), z.number()]) })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) unavailable();
    const poll = await findPoll(db, input.pollId);
    if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Civic poll not found" });
    const [aggregate] = await db.select().from(civicPollAggregates).where(and(eq(civicPollAggregates.pollId, poll.id), eq(civicPollAggregates.isPublished, true))).orderBy(desc(civicPollAggregates.generatedAt)).limit(1);
    if (!aggregate) throw new TRPCError({ code: "NOT_FOUND", message: "No published aggregate is available for this poll" });
    try {
      const response = await invokeLLM({ messages: [{ role: "system", content: "Summarize only the supplied published civic-poll aggregate. Do not infer recommendations, facts, or statistics not present in the input." }, { role: "user", content: JSON.stringify({ title: poll.title, issuer: poll.organizationName, sourceUrl: poll.sourceUrl, totalResponses: aggregate.totalResponses, distribution: aggregate.distributionJson, topDrivers: aggregate.topDriversJson, regionalBreakdown: aggregate.regionalBreakdownJson, methodology: aggregate.methodologyNotes }) }] });
      return { briefing: response, generatedAt: new Date().toISOString(), sourceUrl: poll.sourceUrl ?? null };
    } catch (error) {
      console.warn("[polls.generateDecisionBriefing] assistant unavailable:", (error as Error).message);
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Civic briefing is temporarily unavailable" });
    }
  }),
});
