import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  journeyTemplates,
  journeyNodes,
  activeJourneys,
  actionCompletions,
  institutionCountyOffices,
} from "../../drizzle/schema";
import { eq, and, desc, like, or, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";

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
      if (!db) return [];
      const results = await db
        .select()
        .from(journeyTemplates)
        .where(
          and(
            eq(journeyTemplates.isActive, true),
            input.domain ? eq(journeyTemplates.domain, input.domain) : undefined,
          )
        )
        .orderBy(journeyTemplates.domain)
        .limit(input.limit);
      return results;
    }),

  // Get a single journey template with all its nodes
  getTemplate: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [template] = await db
        .select()
        .from(journeyTemplates)
        .where(eq(journeyTemplates.id, input.id))
        .limit(1);
      if (!template) return null;
      const nodes = await db
        .select()
        .from(journeyNodes)
        .where(eq(journeyNodes.templateId, input.id))
        .orderBy(journeyNodes.stepNumber);
      return { ...template, nodes };
    }),

  // Get template by slug
  getTemplateBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [template] = await db
        .select()
        .from(journeyTemplates)
        .where(eq(journeyTemplates.slug, input.slug))
        .limit(1);
      if (!template) return null;
      const nodes = await db
        .select()
        .from(journeyNodes)
        .where(eq(journeyNodes.templateId, template.id))
        .orderBy(journeyNodes.stepNumber);
      return { ...template, nodes };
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
      });

      return { id: (result as any).insertId, resumeCode, templateId: input.templateId };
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
      const templateIds = journeys.map((j) => j.templateId).filter((v, i, a) => a.indexOf(v) === i);
      if (templateIds.length === 0) return [];
      const templates = await db
        .select()
        .from(journeyTemplates)
        .where(inArray(journeyTemplates.id, templateIds));
      const templateMap = Object.fromEntries(templates.map((t) => [t.id, t]));

      return journeys.map((j) => ({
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

      const completedNodeIds = completions.map((c) => c.nodeId);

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
});
