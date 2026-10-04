/**
 * CIPE Six-Domain Architecture: SURVEY router (migration 0080).
 *
 * A multi-question, single-submission instrument -- structurally distinct
 * from POLL (server/routers/polls.ts, always a single question). One
 * civic_survey_responses row is one respondent's full submission covering
 * every question in the instrument (civic_survey_answers, one row per
 * question answered). Shares the same authorization primitive
 * (requireOrgAccess), the same immutability guarantee (DB triggers, see
 * migration 0080), and the same audit/correction conventions as POLL --
 * that is the "shared architecture" half of the mandate. What's genuinely
 * different: the participation shape itself, and the outcome (a
 * per-question aggregate plus optional cross-tabulation, not a single
 * percentage distribution).
 */
import { z } from "zod";
import { and, desc, eq, ne } from "drizzle-orm";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import {
  civicSurveys,
  civicSurveyQuestions,
  civicSurveyResponses,
  civicSurveyAnswers,
  civicSurveyReceipts,
  civicSurveyAggregates,
  civicSurveyCorrections,
  civicSurveyAuditEvents,
  organizations,
} from "../../drizzle/schema";
import { requireOrgAccess } from "../_core/orgAccess";
import { upsertEngagementIndex } from "./polls";
import { publishCivicNotification } from "../_core/civicNotifications";

const questionInput = z.object({
  questionText: z.string().trim().min(3),
  questionType: z.enum(["text", "single_choice", "multiple_choice", "rating_1_5", "yes_no"]).default("text"),
  optionsJson: z.array(z.object({ id: z.string(), label: z.string() })).optional(),
  isRequired: z.boolean().default(true),
});

export const surveysRouter = router({
  listSurveys: publicProcedure
    .input(z.object({ category: z.string().optional(), jurisdiction: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [and(ne(civicSurveys.status, "draft"), ne(civicSurveys.status, "archived"))];
      if (input?.category) conditions.push(eq(civicSurveys.category, input.category));
      if (input?.jurisdiction) conditions.push(eq(civicSurveys.jurisdiction, input.jurisdiction));
      return db.select().from(civicSurveys).where(and(...conditions)).orderBy(desc(civicSurveys.publishedAt));
    }),

  getSurveyBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [survey] = await db.select().from(civicSurveys).where(eq(civicSurveys.slug, input.slug)).limit(1);
      if (!survey) throw new TRPCError({ code: "NOT_FOUND" });
      const questions = await db.select().from(civicSurveyQuestions).where(eq(civicSurveyQuestions.surveyId, survey.id)).orderBy(civicSurveyQuestions.questionNumber);
      return { survey, questions };
    }),

  listMyOrganizationSurveys: protectedProcedure
    .input(z.object({ organizationId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await requireOrgAccess(db, ctx.user.id, input.organizationId, "viewer");
      return db.select().from(civicSurveys).where(eq(civicSurveys.organizationId, input.organizationId)).orderBy(desc(civicSurveys.createdAt));
    }),

  createSurvey: protectedProcedure
    .input(z.object({
      organizationId: z.number(),
      title: z.string().trim().min(5).max(512),
      description: z.string().trim().optional(),
      category: z.string().trim().optional(),
      jurisdiction: z.string().trim().optional(),
      county: z.string().trim().optional(),
      whyItMatters: z.string().trim().optional(),
      essentialBackground: z.string().trim().optional(),
      resultsVisibility: z.enum(["public", "organization_only", "restricted"]).default("public"),
      isDemo: z.boolean().default(false),
      researchProjectId: z.number().optional(),
      questions: z.array(questionInput).min(1),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await requireOrgAccess(db, ctx.user.id, input.organizationId, "editor");
      const [org] = await db.select({ canonicalName: organizations.canonicalName, verificationStatus: organizations.verificationStatus }).from(organizations).where(eq(organizations.id, input.organizationId)).limit(1);
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organization not found." });
      // Governance fix (same as polls.ts createPoll): requireOrgAccess only
      // checks membership/role, never organization credibility -- gate on
      // verification, not org type, so legitimate independent research
      // orgs are unaffected.
      if (org.verificationStatus !== "verified") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only verified organizations can publish civic surveys. Contact HAKI to verify this organization first." });
      }

      const slug = `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
      const survey = await db.transaction(async (tx) => {
        const [created] = await tx.insert(civicSurveys).values({
          organizationId: input.organizationId,
          createdByUserId: ctx.user.id,
          title: input.title,
          slug,
          description: input.description,
          category: input.category,
          jurisdiction: input.jurisdiction,
          county: input.county,
          whyItMatters: input.whyItMatters,
          essentialBackground: input.essentialBackground,
          resultsVisibility: input.resultsVisibility,
          isDemo: input.isDemo,
          researchProjectId: input.researchProjectId,
          status: "draft",
        }).returning();

        await tx.insert(civicSurveyQuestions).values(
          input.questions.map((q, i) => ({
            surveyId: created.id,
            questionNumber: i + 1,
            questionText: q.questionText,
            questionType: q.questionType,
            optionsJson: q.optionsJson ?? null,
            isRequired: q.isRequired,
          })),
        );

        await tx.insert(civicSurveyAuditEvents).values({ surveyId: created.id, actorUserId: ctx.user.id, actorRole: "editor", eventType: "created", metadata: {} });
        return created;
      });
      return survey;
    }),

  updateSurveyConfiguration: protectedProcedure
    .input(z.object({
      surveyId: z.number(),
      reason: z.string().trim().min(3),
      title: z.string().optional(),
      description: z.string().optional(),
      category: z.string().optional(),
      whyItMatters: z.string().optional(),
      essentialBackground: z.string().optional(),
      resultsVisibility: z.enum(["public", "organization_only", "restricted"]).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [survey] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, input.surveyId)).limit(1);
      if (!survey) throw new TRPCError({ code: "NOT_FOUND" });
      if (!survey.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      await requireOrgAccess(db, ctx.user.id, survey.organizationId, "editor");

      const fieldMap: Record<string, unknown> = {};
      const before: Record<string, unknown> = {};
      for (const key of ["title", "description", "category", "whyItMatters", "essentialBackground", "resultsVisibility"] as const) {
        if (input[key] !== undefined) { fieldMap[key] = input[key]; before[key] = (survey as any)[key]; }
      }
      if (Object.keys(fieldMap).length === 0) throw new TRPCError({ code: "BAD_REQUEST", message: "No fields supplied to update." });

      await db.transaction(async (tx) => {
        for (const key of Object.keys(fieldMap)) {
          await tx.insert(civicSurveyCorrections).values({
            surveyId: input.surveyId, correctedByUserId: ctx.user.id, correctionType: "configuration_update",
            fieldName: key, previousValueJson: before[key] as any, newValueJson: fieldMap[key] as any, reason: input.reason,
          });
        }
        await tx.update(civicSurveys).set({ ...fieldMap, updatedAt: new Date() }).where(eq(civicSurveys.id, input.surveyId));
      });
      const [updated] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, input.surveyId)).limit(1);
      return updated;
    }),

  publishSurvey: protectedProcedure
    .input(z.object({ surveyId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [survey] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, input.surveyId)).limit(1);
      if (!survey) throw new TRPCError({ code: "NOT_FOUND" });
      if (!survey.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      const access = await requireOrgAccess(db, ctx.user.id, survey.organizationId, "admin");
      if (survey.status !== "draft") throw new TRPCError({ code: "BAD_REQUEST", message: `Only a draft survey can be published (current status: ${survey.status}).` });

      await db.update(civicSurveys).set({ status: "open", publishedAt: new Date(), publishedByUserId: ctx.user.id, updatedAt: new Date() }).where(eq(civicSurveys.id, survey.id));
      await db.insert(civicSurveyAuditEvents).values({ surveyId: survey.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "published", metadata: {} });
      const [updated] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, survey.id)).limit(1);
      await upsertEngagementIndex(db, {
        domainType: "survey", domainEntityId: updated.id, organizationId: updated.organizationId,
        title: updated.title, slug: updated.slug, status: updated.status,
        county: updated.county, jurisdiction: updated.jurisdiction, category: updated.category,
      });
      return updated;
    }),

  closeSurvey: protectedProcedure
    .input(z.object({ surveyId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [survey] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, input.surveyId)).limit(1);
      if (!survey) throw new TRPCError({ code: "NOT_FOUND" });
      if (!survey.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      const access = await requireOrgAccess(db, ctx.user.id, survey.organizationId, "admin");
      if (survey.status !== "open") throw new TRPCError({ code: "BAD_REQUEST", message: `Only an open survey can be closed (current status: ${survey.status}).` });

      await db.update(civicSurveys).set({ status: "closed", updatedAt: new Date() }).where(eq(civicSurveys.id, survey.id));
      await db.insert(civicSurveyAuditEvents).values({ surveyId: survey.id, actorUserId: ctx.user.id, actorRole: access.role, eventType: "closed", metadata: {} });
      const [updated] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, survey.id)).limit(1);
      await upsertEngagementIndex(db, {
        domainType: "survey", domainEntityId: updated.id, organizationId: updated.organizationId,
        title: updated.title, slug: updated.slug, status: updated.status,
        county: updated.county, jurisdiction: updated.jurisdiction, category: updated.category,
      });
      return updated;
    }),

  submitSurveyResponse: publicProcedure
    .input(z.object({
      surveyId: z.number(),
      consentGiven: z.boolean(),
      county: z.string().optional(),
      sessionToken: z.string().optional(),
      submissionChannel: z.enum(["web", "ussd"]).default("web"),
      isSeedData: z.boolean().optional(),
      answers: z.array(z.object({
        questionId: z.number(),
        answerText: z.string().optional(),
        answerChoicesJson: z.any().optional(),
      })).min(1),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      if (!input.consentGiven) throw new TRPCError({ code: "BAD_REQUEST", message: "Consent required." });

      const [survey] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, input.surveyId)).limit(1);
      if (!survey || survey.status !== "open") throw new TRPCError({ code: "BAD_REQUEST", message: "Survey is not open for responses." });

      // isSeedData is only ever honored for an authenticated admin caller --
      // same pattern as polls.submitResponse -- so a citizen can never
      // silently mark their own real response as seed data (or vice versa).
      const isSeedData = ctx.user?.role === "admin" ? (input.isSeedData ?? false) : false;

      const { receiptCode } = await db.transaction(async (tx) => {
        const [response] = await tx.insert(civicSurveyResponses).values({
          surveyId: input.surveyId,
          respondentId: ctx.user?.id ?? null,
          sessionToken: input.sessionToken,
          county: input.county,
          isAnonymous: !ctx.user,
          consentGiven: true,
          submissionChannel: input.submissionChannel,
          isSeedData,
        }).returning();

        await tx.insert(civicSurveyAnswers).values(
          input.answers.map((a) => ({ responseId: response.id, questionId: a.questionId, answerText: a.answerText, answerChoicesJson: a.answerChoicesJson })),
        );

        const receiptCode = `SURVEY-${response.id}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        await tx.insert(civicSurveyReceipts).values({ responseId: response.id, receiptCode });
        await tx.update(civicSurveys).set({ totalResponses: survey.totalResponses + 1, updatedAt: new Date() }).where(eq(civicSurveys.id, input.surveyId));
        return { receiptCode };
      });
      if (ctx.user?.id) {
        await publishCivicNotification({
          userId: ctx.user.id,
          notificationType: "survey_response_receipt",
          title: "Survey response receipt ready",
          body: `Your response to "${survey.title}" has been recorded. Receipt: ${receiptCode}`,
          actionUrl: `/cipe?tab=surveys`,
          entityType: "civic_survey",
          entityId: String(survey.id),
        });
      }
      return { success: true, receiptCode };
    }),

  publishSurveyAggregate: protectedProcedure
    .input(z.object({ surveyId: z.number(), methodologyNotes: z.string().trim().max(2000).optional(), includeSeedData: z.boolean().default(false) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [survey] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, input.surveyId)).limit(1);
      if (!survey) throw new TRPCError({ code: "NOT_FOUND" });
      if (!survey.organizationId) throw new TRPCError({ code: "FORBIDDEN", message: "No owning organization to authorize against." });
      const access = await requireOrgAccess(db, ctx.user.id, survey.organizationId, "admin");

      const questions = await db.select().from(civicSurveyQuestions).where(eq(civicSurveyQuestions.surveyId, survey.id)).orderBy(civicSurveyQuestions.questionNumber);
      const responses = await db.select({ id: civicSurveyResponses.id }).from(civicSurveyResponses)
        .where(input.includeSeedData ? eq(civicSurveyResponses.surveyId, survey.id) : and(eq(civicSurveyResponses.surveyId, survey.id), eq(civicSurveyResponses.isSeedData, false)));
      const responseIds = responses.map(r => r.id);
      const answers = responseIds.length > 0 ? await db.select().from(civicSurveyAnswers) : [];
      const relevantAnswers = answers.filter(a => responseIds.includes(a.responseId));

      // Per-question distribution -- the shape POLL cannot produce, since
      // a poll only ever has one question to aggregate.
      const perQuestionJson = questions.map((q) => {
        const qAnswers = relevantAnswers.filter(a => a.questionId === q.id);
        if (q.questionType === "text") {
          return { questionId: q.id, questionText: q.questionText, questionType: q.questionType, responseCount: qAnswers.length };
        }
        const counts = new Map<string, number>();
        for (const a of qAnswers) {
          const choices: string[] = Array.isArray(a.answerChoicesJson) ? a.answerChoicesJson : a.answerText ? [a.answerText] : [];
          for (const c of choices) counts.set(c, (counts.get(c) ?? 0) + 1);
        }
        const total = qAnswers.length;
        const options = (Array.isArray(q.optionsJson) ? q.optionsJson : []) as { id: string; label: string }[];
        const distribution = (options.length > 0 ? options.map(o => o.id) : [...counts.keys()]).map((optionId) => {
          const count = counts.get(optionId) ?? 0;
          const label = options.find(o => o.id === optionId)?.label ?? optionId;
          return { optionId, label, count, percentage: total > 0 ? Math.round((count / total) * 100) : 0 };
        });
        return { questionId: q.id, questionText: q.questionText, questionType: q.questionType, responseCount: total, distribution };
      });

      const [aggregate] = await db.insert(civicSurveyAggregates).values({
        surveyId: survey.id,
        totalResponses: responseIds.length,
        perQuestionJson,
        methodologyNotes: input.methodologyNotes ?? `Published aggregate over ${responseIds.length} recorded response(s), computed directly from civic_survey_responses/civic_survey_answers.${input.includeSeedData ? " Includes system-generated pre-launch interface-testing data." : " System-generated pre-launch interface-testing data excluded."}`,
        isPublished: true,
        publishedAt: new Date(),
        publishedBy: ctx.user.id,
      }).returning();

      await db.insert(civicSurveyAuditEvents).values({
        surveyId: survey.id, actorUserId: ctx.user.id, actorRole: access.role,
        eventType: "aggregate_published", metadata: { aggregateId: aggregate.id, totalResponses: responseIds.length, includeSeedData: input.includeSeedData },
      });
      return aggregate;
    }),

  getSurveyAuditTrail: protectedProcedure
    .input(z.object({ surveyId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [survey] = await db.select().from(civicSurveys).where(eq(civicSurveys.id, input.surveyId)).limit(1);
      if (!survey) throw new TRPCError({ code: "NOT_FOUND" });
      if (!survey.organizationId) throw new TRPCError({ code: "FORBIDDEN" });
      await requireOrgAccess(db, ctx.user.id, survey.organizationId, "viewer");
      const [auditEvents, corrections] = await Promise.all([
        db.select().from(civicSurveyAuditEvents).where(eq(civicSurveyAuditEvents.surveyId, input.surveyId)).orderBy(desc(civicSurveyAuditEvents.createdAt)),
        db.select().from(civicSurveyCorrections).where(eq(civicSurveyCorrections.surveyId, input.surveyId)).orderBy(desc(civicSurveyCorrections.createdAt)),
      ]);
      return { auditEvents, corrections };
    }),
});
