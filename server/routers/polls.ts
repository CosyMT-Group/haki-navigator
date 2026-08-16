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

export interface PollAnalytics {
  pollId: string;
  totalResponses: number;
  distribution: Array<{ optionId: string; label: string; count: number; percentage: number }>;
  topDrivers: Array<{ reason: string; count: number; percentage: number }>;
  regionalBreakdown: Array<{ county: string; count: number; percentage: number }>;
  aiThemes: Array<{ theme: string; sentiment: string; mentionPct: number; summary: string }>;
  lastUpdated: string | null;
  dataStatus: "illustrative" | "recorded";
  methodologyNotes?: string;
}

export interface IntelligentPoll {
  id: string | number;
  title: string;
  slug: string;
  organization: {
    name: string;
    verified: boolean;
    type: "parliamentary" | "ministry" | "county" | "independent_agency" | "other";
    logoBadge?: string;
  };
  whyItMatters: string;
  essentialBackground: string;
  policyComparison?: {
    currentPolicy: string;
    proposedPolicy: string;
    keyDifferences: string[];
  };
  estimatedTimeSeconds: number;
  closingDate: string | null;
  timezone: string;
  totalResponses: number;
  category: string;
  jurisdiction: "national" | "county" | "regional";
  county?: string;
  pollType: "scale_5" | "yes_no" | "multiple_choice" | "priority_ranking" | "scenario_comparison" | "budget_allocation";
  question: string;
  options: Array<{
    id: string;
    label: string;
    description?: string;
    icon?: string;
  }>;
  scenarios?: Array<{
    id: string;
    title: string;
    description: string;
    pros: string[];
    cons: string[];
  }>;
  budgetCategories?: Array<{
    id: string;
    label: string;
    currentAllocPct: number;
  }>;
  influenceReasons: string[];
  relatedConsultationSlug?: string;
  relatedJourneySlug?: string;
  relatedLawUrl?: string;
  status: "active" | "closing_soon" | "completed" | "inactive";
  isDemo?: boolean;
  sourceUrl?: string | null;
  verificationStatus?: string;
  dataStatus?: "illustrative" | "recorded";
}

function jsonValue<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

function mapPoll(row: any): IntelligentPoll {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    organization: { 
      name: row.organizationName, 
      verified: Boolean(row.isIssuerVerified), 
      type: row.organizationType as IntelligentPoll["organization"]["type"], 
      logoBadge: row.logoUrl ?? undefined 
    },
    whyItMatters: row.whyItMatters,
    essentialBackground: row.essentialBackground,
    policyComparison: jsonValue(row.policyComparison, undefined),
    estimatedTimeSeconds: row.estimatedTimeSeconds,
    closingDate: row.closingDate?.toISOString?.() ?? (row.closingDate ? new Date(row.closingDate).toISOString() : null),
    timezone: row.timezone,
    totalResponses: row.totalResponses,
    category: row.category,
    jurisdiction: row.jurisdiction as IntelligentPoll["jurisdiction"],
    county: row.county ?? undefined,
    pollType: row.pollType as IntelligentPoll["pollType"],
    question: row.question,
    options: jsonValue(row.optionsJson, []),
    scenarios: jsonValue(row.scenariosJson, undefined),
    budgetCategories: jsonValue(row.budgetCategoriesJson, undefined),
    influenceReasons: jsonValue(row.influenceReasonsJson, []),
    relatedConsultationSlug: row.relatedConsultationSlug ?? undefined,
    relatedJourneySlug: row.relatedJourneySlug ?? undefined,
    relatedLawUrl: row.relatedLawUrl ?? undefined,
    status: row.status as IntelligentPoll["status"],
    isDemo: Boolean(row.isDemo),
    verificationStatus: row.verificationStatus ?? "unverified",
    sourceUrl: row.sourceUrl ?? undefined,
    dataStatus: row.isDemo ? "illustrative" : "recorded",
  };
}

export const pollsRouter = router({
  listPolls: publicProcedure
    .input(z.object({ 
      category: z.string().optional(), 
      jurisdiction: z.string().optional(), 
      status: z.string().optional(), 
      search: z.string().optional() 
    }).optional())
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

  getPollBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      try {
        const [row] = await db.select().from(civicPolls).where(eq(civicPolls.slug, input.slug)).limit(1);
        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
        return mapPoll(row);
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.warn("[polls.getPollBySlug] canonical DB error:", (error as Error).message);
        unavailable();
      }
    }),

  submitResponse: publicProcedure
    .input(z.object({
      pollId: z.union([z.string(), z.number()]),
      voteId: z.string(),
      selectedReasons: z.array(z.string()),
      county: z.string().optional(),
      isAnonymous: z.boolean().default(true),
      consentGiven: z.boolean(),
      enableNotifications: z.boolean().default(false),
      email: z.string().email().optional(),
      identityVerificationId: z.string().optional(),
      verificationToken: z.string().optional(),
      verificationId: z.number().optional(),
      comment: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      
      const pollId = typeof input.pollId === "string" ? parseInt(input.pollId, 10) : input.pollId;

      if (!input.consentGiven) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Consent is required to submit a response" });
      }

      try {
        return await db.transaction(async (tx) => {
          const [poll] = await tx.select().from(civicPolls).where(eq(civicPolls.id, pollId as any)).limit(1);
          if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
          if (poll.status !== "active") throw new TRPCError({ code: "BAD_REQUEST", message: "This poll is no longer accepting responses" });

          const sessionToken = nanoid(24);
          const [response] = await tx.insert(civicPollResponses).values({
            pollId: pollId as any,
            sessionToken,
            voteId: input.voteId,
            selectedReasonsJson: input.selectedReasons,
            county: input.county,
            isAnonymous: input.isAnonymous,
            consentGiven: input.consentGiven,
            enableNotifications: input.enableNotifications,
            identityVerificationId: input.identityVerificationId ? Number(input.identityVerificationId) : null,
          }).returning({ id: civicPollResponses.id });

          const receiptCode = `HK-${poll.slug.slice(0, 4).toUpperCase()}-${nanoid(6).toUpperCase()}`;
          await tx.insert(civicPollReceipts).values({
            responseId: response.id,
            receiptCode,
          });

          await tx.update(civicPolls)
            .set({ totalResponses: sql`${civicPolls.totalResponses} + 1` })
            .where(eq(civicPolls.id, pollId as any));

          if (input.enableNotifications && input.email) {
            await tx.insert(civicPollNotificationSubscriptions).values({
              pollId: pollId as any,
              email: input.email,
              subscribedAt: new Date(),
            }).onDuplicateKeyUpdate({ set: { subscribedAt: new Date() } });
          }

          return { success: true, receiptCode, sessionToken };
        });
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("[polls.submitResponse] error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to submit response" });
      }
    }),

  getPollAnalytics: publicProcedure
    .input(z.object({ slug: z.string().optional(), pollId: z.union([z.string(), z.number()]).optional() }))
    .query(async ({ input }): Promise<PollAnalytics> => {
      const db = await getDb();
      if (!db) unavailable();
      
      try {
        let poll;
        if (input.pollId) {
          const id = typeof input.pollId === "string" ? parseInt(input.pollId, 10) : input.pollId;
          [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, id)).limit(1);
        } else if (input.slug) {
          [poll] = await db.select().from(civicPolls).where(eq(civicPolls.slug, input.slug)).limit(1);
        }
        if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });

        const [published] = await db
          .select()
          .from(civicPollAggregates)
          .where(and(eq(civicPollAggregates.pollId, poll.id), eq(civicPollAggregates.isPublished, true)))
          .orderBy(desc(civicPollAggregates.generatedAt))
          .limit(1);

        if (published) {
          return {
            pollId: poll.slug,
            totalResponses: published.totalResponses,
            distribution: jsonValue(published.distributionJson, []),
            topDrivers: jsonValue(published.topDriversJson, []),
            regionalBreakdown: jsonValue(published.regionalBreakdownJson, []),
            aiThemes: jsonValue(published.aiThemesJson, []),
            lastUpdated: published.generatedAt ? published.generatedAt.toISOString() : null,
            dataStatus: poll.isDemo ? "illustrative" : "recorded",
            methodologyNotes: published.methodologyNotes ?? undefined,
          };
        }

        // Fallback to real-time aggregation if no published aggregate exists
        const responses = await db.select().from(civicPollResponses).where(eq(civicPollResponses.pollId, poll.id));
        const options = jsonValue<any[]>(poll.optionsJson, []);
        const total = responses.length;
        
        const distribution = options.map(opt => {
          const count = responses.filter(r => r.voteId === opt.id).length;
          return { optionId: opt.id, label: opt.label, count, percentage: total > 0 ? Math.round((count / total) * 100) : 0 };
        });

        return {
          pollId: poll.slug,
          totalResponses: total,
          distribution,
          topDrivers: [],
          regionalBreakdown: [],
          aiThemes: [],
          lastUpdated: new Date().toISOString(),
          dataStatus: poll.isDemo ? "illustrative" : "recorded",
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("[polls.getPollAnalytics] error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to load analytics" });
      }
    }),

  generateDecisionBriefing: publicProcedure
    .input(z.object({ pollSlug: z.string().optional(), pollId: z.union([z.string(), z.number()]).optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      
      let poll;
      if (input.pollId) {
        const id = typeof input.pollId === "string" ? parseInt(input.pollId, 10) : input.pollId;
        if (!isNaN(id)) {
          [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, id)).limit(1);
        }
      } 
      
      if (!poll && input.pollSlug) {
        [poll] = await db.select().from(civicPolls).where(eq(civicPolls.slug, input.pollSlug)).limit(1);
      }
      
      if (!poll) throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });

      const prompt = `You are Haki Navigator's Decision Intelligence AI.
Poll Question: ${poll.question}
Why It Matters: ${poll.whyItMatters}
Background: ${poll.essentialBackground}

Generate a concise, high-impact decision briefing for a citizen who is about to vote.
Focus on:
1. The real-world impact of each choice.
2. Hidden institutional consequences.
3. How this links to their constitutional rights.
Return concise markdown.`;

      const response = await invokeLLM({
        messages: [
          { role: "system", content: "You are Haki Navigator Decision Intelligence Layer." },
          { role: "user", content: prompt },
        ],
      });
      return { briefing: (response.choices[0]?.message?.content as string) ?? "" };
    }),

  askPollHaki: publicProcedure
    .input(z.object({ 
      pollId: z.union([z.string(), z.number()]), 
      query: z.string().optional(),
      question: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      const id = typeof input.pollId === "string" ? parseInt(input.pollId, 10) : input.pollId;
      const [poll] = await db.select().from(civicPolls).where(eq(civicPolls.id, id)).limit(1);
      if (!poll) throw new TRPCError({ code: "NOT_FOUND" });

      const query = input.query || input.question || "";
      const prompt = `You are Haki Navigator's Poll Intelligence Assistant.
Poll Question: ${poll.question}
Context: ${poll.whyItMatters}
User Query: ${query}

Provide a grounded, neutral, and helpful response.
Return concise markdown.`;

      const response = await invokeLLM({
        messages: [
          { role: "system", content: "You are Haki Navigator Poll Assistant." },
          { role: "user", content: prompt },
        ],
      });
      return { response: (response.choices[0]?.message?.content as string) ?? "" };
    }),
});
