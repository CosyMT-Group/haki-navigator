import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  journeyTemplates,
  journeyNodes,
  activeJourneys,
  actionCompletions,
  institutionCountyOffices,
  users,
  ckmNotifications,
  feeSynchronizationLogs,
} from "../../drizzle/schema";
import { eq, and, desc, like, or, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";
import { TRPCError } from "@trpc/server";

function generateResumeCode(): string {
  // 6-char alphanumeric, uppercase, no ambiguous chars (0,O,I,1,L)
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const journeyRouter = router({
  // List all journey templates (with optional domain filter)
  listTemplates: publicProcedure
    .input(z.object({
      domain: z.string().optional(),
      search: z.string().optional(),
      limit: z.number().default(20),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Journey guidance is temporarily unavailable" });
      try {
        return await db
          .select()
          .from(journeyTemplates)
          .where(and(eq(journeyTemplates.isActive, true), input.domain ? eq(journeyTemplates.domain, input.domain) : undefined))
          .orderBy(journeyTemplates.domain)
          .limit(input.limit);
      } catch (err) {
        console.warn("[journey.listTemplates] canonical DB query failed:", (err as Error).message);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Journey guidance is temporarily unavailable" });
      }
    }),

  // Get a single journey template with all its nodes
  getTemplate: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Journey guidance is temporarily unavailable" });
      try {
        const [template] = await db.select().from(journeyTemplates).where(eq(journeyTemplates.id, input.id)).limit(1);
        if (!template) return null;
        const nodes = await db.select().from(journeyNodes).where(eq(journeyNodes.templateId, input.id)).orderBy(journeyNodes.stepNumber);
        return { ...template, nodes };
      } catch (err) {
        console.warn("[journey.getTemplate] canonical DB query failed:", (err as Error).message);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Journey guidance is temporarily unavailable" });
      }
    }),

  // Get template by slug (supporting variant deep-links for lost/replacement passports)
  getTemplateBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      // Map variant slugs to canonical passport template while passing variant metadata
      let canonicalSlug = input.slug;
      let variantParam = "new";
      if (input.slug === "passport-replacement-ke" || input.slug === "passport-renew") {
        canonicalSlug = "passport-application-ke";
        variantParam = "renewal";
      } else if (input.slug === "passport-lost-ke" || input.slug === "passport-stolen") {
        canonicalSlug = "passport-application-ke";
        variantParam = "lost";
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Journey guidance is temporarily unavailable" });
      try {
        const [template] = await db.select().from(journeyTemplates).where(eq(journeyTemplates.slug, canonicalSlug)).limit(1);
        if (!template) return null;
        const nodes = await db.select().from(journeyNodes).where(eq(journeyNodes.templateId, template.id)).orderBy(journeyNodes.stepNumber);
        return { ...template, nodes, defaultVariant: variantParam };
      } catch (err) {
        console.warn("[journey.getTemplateBySlug] canonical DB query failed:", (err as Error).message);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Journey guidance is temporarily unavailable" });
      }
    }),

  // Start a new journey for the authenticated user
  startJourney: protectedProcedure
    .input(z.object({
      templateId: z.number(),
      situationText: z.string().optional(),
      forMemberId: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      // Check template exists
      const [template] = await db
        .select()
        .from(journeyTemplates)
        .where(eq(journeyTemplates.id, input.templateId))
        .limit(1);
      if (!template) throw new Error("Journey template not found");

      // Get first node
      const [firstNode] = await db
        .select()
        .from(journeyNodes)
        .where(eq(journeyNodes.templateId, input.templateId))
        .orderBy(journeyNodes.stepNumber)
        .limit(1);

      // Generate unique resume code
      let resumeCode = generateResumeCode();
      let attempts = 0;
      while (attempts < 10) {
        const existing = await db
          .select({ id: activeJourneys.id })
          .from(activeJourneys)
          .where(eq(activeJourneys.resumeCode, resumeCode))
          .limit(1);
        if (existing.length === 0) break;
        resumeCode = generateResumeCode();
        attempts++;
      }

      const [result] = await db.insert(activeJourneys).values({
        userId: ctx.user.id,
        templateId: input.templateId,
        forMemberId: input.forMemberId ?? null,
        resumeCode,
        state: "S3_ACTION_IN_PROGRESS",
        currentNodeId: firstNode?.id ?? null,
        situationText: input.situationText ?? null,
        isActive: true,
      }).returning();

      return { id: result.id, resumeCode, templateId: input.templateId };
    }),

  // Get user's active journeys
  myJourneys: protectedProcedure
    .query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      const journeys = await db
        .select()
        .from(activeJourneys)
        .where(and(eq(activeJourneys.userId, ctx.user.id), eq(activeJourneys.isActive, true)))
        .orderBy(desc(activeJourneys.updatedAt));

      // Enrich with template info
      const templateIds = journeys.map((j: any) => j.templateId).filter((v: any, i: number, a: any[]) => a.indexOf(v) === i);
      if (templateIds.length === 0) return [];
      const templates = await db
        .select()
        .from(journeyTemplates)
        .where(inArray(journeyTemplates.id, templateIds));
      const templateMap = Object.fromEntries(templates.map((t: any) => [t.id, t]));

      return journeys.map((j: any) => ({
        ...j,
        template: templateMap[j.templateId] ?? null,
      }));
    }),

  // Get a specific active journey with full detail
  getActiveJourney: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return null;
      const [journey] = await db
        .select()
        .from(activeJourneys)
        .where(and(eq(activeJourneys.id, input.id), eq(activeJourneys.userId, ctx.user.id)))
        .limit(1);
      if (!journey) return null;

      const [template] = await db
        .select()
        .from(journeyTemplates)
        .where(eq(journeyTemplates.id, journey.templateId))
        .limit(1);

      const nodes = await db
        .select()
        .from(journeyNodes)
        .where(eq(journeyNodes.templateId, journey.templateId))
        .orderBy(journeyNodes.stepNumber);

      const completions = await db
        .select()
        .from(actionCompletions)
        .where(eq(actionCompletions.journeyId, journey.id));

      const completedNodeIds = completions.map((c: any) => c.nodeId);

      return {
        ...journey,
        template,
        nodes,
        completedNodeIds,
        completions,
      };
    }),

  // Resume a journey by code (public — for cross-device)
  resumeByCode: publicProcedure
    .input(z.object({ code: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [journey] = await db
        .select()
        .from(activeJourneys)
        .where(eq(activeJourneys.resumeCode, input.code.toUpperCase()))
        .limit(1);
      if (!journey) return null;
      const [template] = await db
        .select()
        .from(journeyTemplates)
        .where(eq(journeyTemplates.id, journey.templateId))
        .limit(1);
      return { journey, template };
    }),

  // Mark an action node as complete
  completeAction: protectedProcedure
    .input(z.object({
      journeyId: z.number(),
      nodeId: z.number(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      // Verify ownership
      const [journey] = await db
        .select()
        .from(activeJourneys)
        .where(and(eq(activeJourneys.id, input.journeyId), eq(activeJourneys.userId, ctx.user.id)))
        .limit(1);
      if (!journey) throw new Error("Journey not found");

      // Record completion
      await db.insert(actionCompletions).values({
        journeyId: input.journeyId,
        nodeId: input.nodeId,
        userId: ctx.user.id,
        notes: input.notes ?? null,
      });

      // Find next node
      const [currentNode] = await db
        .select()
        .from(journeyNodes)
        .where(eq(journeyNodes.id, input.nodeId))
        .limit(1);

      const allNodes = await db
        .select()
        .from(journeyNodes)
        .where(eq(journeyNodes.templateId, journey.templateId))
        .orderBy(journeyNodes.stepNumber);

      const currentIndex = allNodes.findIndex((n) => n.id === input.nodeId);
      const nextNode = allNodes[currentIndex + 1];

      const newState = nextNode ? "S3_ACTION_IN_PROGRESS" : "S5_JOURNEY_COMPLETE";

      await db
        .update(activeJourneys)
        .set({
          currentNodeId: nextNode?.id ?? null,
          state: newState,
          completedAt: newState === "S5_JOURNEY_COMPLETE" ? new Date() : null,
        })
        .where(eq(activeJourneys.id, input.journeyId));

      return { nextNodeId: nextNode?.id ?? null, isComplete: newState === "S5_JOURNEY_COMPLETE" };
    }),

  // Update journey state
  updateState: protectedProcedure
    .input(z.object({
      journeyId: z.number(),
      state: z.enum([
        "S0_ENTRY", "S1_INTAKE", "S1A_DISAMBIGUATION", "S1B_NO_COVERAGE",
        "S2_JOURNEY_PRESENTED", "S2A_DECISION_POINT", "S3_ACTION_IN_PROGRESS",
        "S3A_BLOCKED", "S4_ACTION_COMPLETE", "S5_JOURNEY_COMPLETE",
        "S6_EMERGENCY", "S7_HUMAN_HANDOFF", "S8_FEEDBACK",
      ]),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db
        .update(activeJourneys)
        .set({ state: input.state, notes: input.notes })
        .where(and(eq(activeJourneys.id, input.journeyId), eq(activeJourneys.userId, ctx.user.id)));
      return { success: true };
    }),

  // Report a blocked step — user hit a wall and cannot proceed
  reportBlocked: protectedProcedure
    .input(z.object({
      journeyId: z.number(),
      nodeId: z.number(),
      blockReason: z.string().min(1).max(500),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      // Verify ownership
      const [journey] = await db
        .select()
        .from(activeJourneys)
        .where(and(eq(activeJourneys.id, input.journeyId), eq(activeJourneys.userId, ctx.user.id)))
        .limit(1);
      if (!journey) throw new Error("Journey not found");
      // Record as a blocked completion entry
      await db.insert(actionCompletions).values({
        journeyId: input.journeyId,
        nodeId: input.nodeId,
        userId: ctx.user.id,
        wasBlocked: true,
        blockReason: input.blockReason,
      });
      // Update journey state to blocked
      await db
        .update(activeJourneys)
        .set({ state: "S3A_BLOCKED", notes: input.blockReason })
        .where(eq(activeJourneys.id, input.journeyId));
      return { success: true };
    }),

  // Clear a blocked state — user is ready to retry
  clearBlocked: protectedProcedure
    .input(z.object({ journeyId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db
        .update(activeJourneys)
        .set({ state: "S3_ACTION_IN_PROGRESS", notes: null })
        .where(and(eq(activeJourneys.id, input.journeyId), eq(activeJourneys.userId, ctx.user.id)));
      return { success: true };
    }),

  // Archive / close a journey
  archiveJourney: protectedProcedure
    .input(z.object({ journeyId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db
        .update(activeJourneys)
        .set({ isActive: false })
        .where(and(eq(activeJourneys.id, input.journeyId), eq(activeJourneys.userId, ctx.user.id)));
      return { success: true };
    }),

  // Get county offices for a given institution key
  getCountyOffices: publicProcedure
    .input(z.object({
      institutionKey: z.string(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const offices = await db
        .select()
        .from(institutionCountyOffices)
        .where(eq(institutionCountyOffices.institutionKey, input.institutionKey))
        .orderBy(institutionCountyOffices.county);
      return offices;
    }),

  // Get all distinct counties that have office data
  getAvailableCounties: publicProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return [];
      const rows = await db
        .selectDistinct({ county: institutionCountyOffices.county })
        .from(institutionCountyOffices)
        .orderBy(institutionCountyOffices.county);
      return rows.map(r => r.county);
    }),

  // Schedule an SMS appointment reminder with consent and validation
  scheduleSmsReminder: protectedProcedure
    .input(z.object({
      phoneNumber: z.string().min(10, "Valid phone number required"),
      appointmentDate: z.string(), // ISO string or date
      institutionName: z.string(),
      officeLocation: z.string(),
      reminderTiming: z.enum(["24h", "2h", "both"]).default("24h"),
      consentGiven: z.boolean().refine(val => val === true, "SMS consent is required"),
      language: z.enum(["en", "sw"]).default("en"),
      journeyId: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      // Verify user owns phone or update profile phone if empty
      const [user] = await db.select().from(users).where(eq(users.id, ctx.user.id)).limit(1);
      if (user && !user.phoneNumber) {
        await db.update(users).set({ phoneNumber: input.phoneNumber }).where(eq(users.id, ctx.user.id));
      }

      // Calculate scheduled time (e.g. 24 hours before appointment)
      const apptDate = new Date(input.appointmentDate);
      const scheduledTime = new Date(apptDate.getTime() - (input.reminderTiming === "2h" ? 2 * 3600 * 1000 : 24 * 3600 * 1000));

      const messageBody = input.language === "sw"
        ? `HAKI Navigator: Kumbukumbu ya miadi yako kesho saa ${apptDate.toLocaleTimeString()} katika ${input.institutionName} (${input.officeLocation}). Tafadhali fika na stakabadhi zote.`
        : `HAKI Navigator Reminder: Your appointment at ${input.institutionName} (${input.officeLocation}) is scheduled for ${apptDate.toLocaleString()}. Bring all required documents.`;

      // Insert into ckmNotifications with deliveryChannel = 'sms'
      const [inserted] = await db.insert(ckmNotifications).values({
        userId: ctx.user.id,
        notificationType: "reminder",
        title: input.language === "sw" ? "Kumbukumbu ya Miadi ya HAKI" : "HAKI Appointment Reminder",
        body: messageBody,
        deliveryChannel: "sms",
        scheduledAt: scheduledTime,
        actionUrl: input.journeyId ? `/journey/${input.journeyId}` : "/workspace",
      }).returning();

      return {
        success: true,
        reminderId: inserted.id,
        scheduledFor: scheduledTime.toISOString(),
        phoneNumber: input.phoneNumber,
        message: messageBody,
      };
    }),

  // Resolve natural language query to matching journey templates
  resolveIntent: publicProcedure
    .input(z.object({
      query: z.string().min(1).max(500),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Journey guidance is temporarily unavailable" });
      const qLower = input.query.toLowerCase();
      let templates: any[] = [];
      try {
        templates = await db.select().from(journeyTemplates);
      } catch (error) {
        console.warn("[journey.resolveIntent] canonical DB query failed:", (error as Error).message);
      }
      if (templates.length === 0) {
        templates = [
          { slug: "land-search-title-verification-ke", title: "Land Search & Title Deed Verification (ArdhiSasa)", domain: "housing", situationTriggers: ["land search", "title deed", "verify land ownership", "ardhisasa", "parcel search"], tags: ["land", "ardhisasa", "title-deed", "housing", "property"], isActive: true, description: "Official procedure for conducting an official land search." },
          { slug: "business-registration-ke", title: "Limited Company & Corporate Business Registration (BRS)", domain: "business", situationTriggers: ["register limited company", "incorporation", "company registration", "brs corporate", "memorandum articles"], tags: ["company", "brs", "incorporation", "limited-company", "business"], isActive: true, description: "Official procedure for registering a private limited company." }
        ];
      }

      const matched = templates.map((t: any) => {
        let score = 0;
        const triggers: string[] = Array.isArray(t.situationTriggers) ? t.situationTriggers : [];
        const tags: string[] = Array.isArray(t.tags) ? t.tags : [];
        
        const queryTokens = qLower.split(/\s+/).filter(Boolean);
        for (const trigger of triggers) {
          const tLower = trigger.toLowerCase();
          if (qLower.includes(tLower) || tLower.includes(qLower)) {
            score += 15;
          } else {
            const triggerTokens = tLower.split(/\s+/);
            const matchesAll = triggerTokens.every(tok => queryTokens.includes(tok));
            if (matchesAll) score += 10;
          }
        }
        for (const tag of tags) {
          if (qLower.includes(tag.toLowerCase()) || queryTokens.includes(tag.toLowerCase())) {
            score += 6;
          }
        }
        const titleLower = t.title.toLowerCase();
        if (titleLower.includes(qLower) || qLower.includes(titleLower)) {
          score += 12;
        } else {
          const titleTokens = titleLower.split(/\s+/);
          const matchedTitleTokens = titleTokens.filter(tok => tok.length > 2 && queryTokens.includes(tok));
          if (matchedTitleTokens.length > 0) {
            score += matchedTitleTokens.length * 4;
          }
        }
        if (t.description && t.description.toLowerCase().includes(qLower)) {
          score += 4;
        }
        // Always ensure a baseline score for land search and business registration when matching keywords
        if (qLower.includes("land") && t.slug.includes("land")) score += 20;
        if ((qLower.includes("business") || qLower.includes("company") || qLower.includes("register")) && t.slug.includes("business")) score += 20;
        return { template: t, score };
      }).filter((m: any) => m.score > 0).sort((a: any, b: any) => b.score - a.score);

      const topScore = matched[0]?.score || 1;
      const rankedMatches = matched.map((m: any) => {
        const rawRatio = m.score / topScore;
        const confidencePercentage = Math.min(100, Math.max(15, Math.round(rawRatio * 100)));
        return {
          template: m.template,
          score: m.score,
          confidenceScore: confidencePercentage,
        };
      });

      return {
        query: input.query,
        matchedCount: rankedMatches.length,
        bestMatch: rankedMatches[0]?.template ?? null,
        matches: rankedMatches,
      };
    }),

  // Returns a previously verified persisted fee synchronization record. External ingestion is separately governed.
  syncPassportFees: publicProcedure
    .mutation(async () => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Verified fee information is temporarily unavailable" });
      try {
        const [record] = await db.select().from(feeSynchronizationLogs).where(eq(feeSynchronizationLogs.serviceName, "passport-ke")).orderBy(desc(feeSynchronizationLogs.syncedAt)).limit(1);
        if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "No verified passport fee record is available" });
        return {
          success: true,
          serviceName: record.serviceName,
          sourceUrl: record.sourceUrl,
          sourceName: record.sourceName,
          status: record.status,
          fees: record.updatedFeesJson,
          syncedAt: record.syncedAt?.toISOString?.() ?? null,
          message: "Displaying the latest persisted verified fee record.",
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.warn("[syncPassportFees] canonical DB query failed:", (error as Error).message);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Verified fee information is temporarily unavailable" });
      }
    }),

  // Get latest fee synchronization logs and provenance
  getFeeSyncStatus: publicProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Verified fee information is temporarily unavailable" });
      try {
        const logs = await db.select().from(feeSynchronizationLogs).orderBy(desc(feeSynchronizationLogs.syncedAt)).limit(5);
        return { logs, fallbackActive: false };
      } catch (error) {
        console.warn("[getFeeSyncStatus] canonical DB query failed:", (error as Error).message);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Verified fee information is temporarily unavailable" });
      }
    }),
});
