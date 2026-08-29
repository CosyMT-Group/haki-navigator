import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { consultations, consultationQuestions, participationResponses, responseAnswers, responseReceipts, aggregatePublications, moderationReports, consultationAuditEvents, cipeIdentityVerifications } from "../../drizzle/schema";
import { eq, and, desc, count, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import { publishCivicNotification } from "../_core/civicNotifications";
import { dispatchRealtimeFeedEvent } from "../_core/realtimeFeed";

const HASH_SALT = "HAKI_NAVIGATOR_CIPE_SALT_2026_KE";
function generateSha256(val: string): string {
  return crypto.createHash("sha256").update(val.trim().toUpperCase() + ":" + HASH_SALT).digest("hex");
}

export const participationRouter = router({
  listOpenPulses: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    
    const results = await db
      .select({
        consultation: consultations,
        responseCount: count(participationResponses.id)
      })
      .from(consultations)
      .leftJoin(participationResponses, eq(participationResponses.consultationId, consultations.id))
      .where(and(eq(consultations.mode, "community_pulse"), eq(consultations.status, "open")))
      .groupBy(consultations.id)
      .orderBy(desc(consultations.createdAt));

    return results.map((r: any) => ({
      ...r.consultation,
      isDemo: r.consultation.slug.startsWith("demo-"),
      responseCount: r.responseCount
    }));
  }),

  getPulse: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [consultation] = await db
        .select()
        .from(consultations)
        .where(eq(consultations.slug, input.slug))
        .limit(1);

      if (!consultation) throw new TRPCError({ code: "NOT_FOUND" });

      const questions = await db
        .select()
        .from(consultationQuestions)
        .where(eq(consultationQuestions.consultationId, consultation.id))
        .orderBy(desc(consultationQuestions.questionNumber));

      return { consultation, questions };
    }),

  submitResponse: publicProcedure
    .input(z.object({
      consultationId: z.number(),
      isAnonymous: z.boolean(),
      consentGiven: z.boolean(),
      verificationToken: z.string().optional(),
      verificationId: z.number().optional(),
      answers: z.array(z.object({
        questionId: z.number(),
        answerText: z.string().optional(),
        answerChoicesJson: z.any().optional()
      }))
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      if (!input.consentGiven) throw new TRPCError({ code: "BAD_REQUEST", message: "Consent required" });

      const [consultation] = await db.select().from(consultations).where(eq(consultations.id, input.consultationId)).limit(1);
      if (!consultation || consultation.status !== "open") throw new TRPCError({ code: "BAD_REQUEST", message: "Consultation not open" });

      let vRecord: any = null;
      if (input.verificationToken || input.verificationId) {
        if (input.verificationToken) {
          const [rec] = await db.select().from(cipeIdentityVerifications)
            .where(eq(cipeIdentityVerifications.verificationToken, input.verificationToken)).limit(1);
          if (rec) vRecord = rec;
        } else if (input.verificationId) {
          const [rec] = await db.select().from(cipeIdentityVerifications)
            .where(eq(cipeIdentityVerifications.id, input.verificationId)).limit(1);
          if (rec) vRecord = rec;
        }
      }

      const isVerified = vRecord && vRecord.status === "verified";
      const identityHash = isVerified ? generateSha256(`${vRecord.nationalIdHash}:${input.consultationId}`) : null;

      if (identityHash) {
        const existing = await db.select().from(participationResponses)
          .where(and(eq(participationResponses.consultationId, input.consultationId), eq(participationResponses.identityHash, identityHash)))
          .limit(1);

        if (existing && existing.length > 0) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "This verified identity has already submitted a response for this consultation. 'One Verified Person, One Participation' is strictly enforced."
          });
        }
      }

      const responseId = await db.transaction(async (tx) => {
        const [resp] = await tx.insert(participationResponses).values({
          consultationId: input.consultationId,
          respondentId: ctx.user?.id || null,
          isAnonymous: input.isAnonymous,
          consentGiven: true,
          submittedAt: new Date(),
          verificationId: vRecord?.id || null,
          identityHash: identityHash || null,
          isIdentityVerified: isVerified ? true : false
        }).returning();

        if (input.answers.length > 0) {
          await tx.insert(responseAnswers).values(
            input.answers.map((ans) => ({
              responseId: resp.id,
              questionId: ans.questionId,
              answerText: ans.answerText,
              answerChoicesJson: ans.answerChoicesJson
            }))
          );
        }

        const receiptCode = `HAKI-${uuidv4().substring(0, 8).toUpperCase()}`;
        await tx.insert(responseReceipts).values({
          responseId: resp.id,
          receiptCode,
          issuedAt: new Date()
        });

        return { id: resp.id, receiptCode, isIdentityVerified: isVerified };
      });

      if (ctx.user) {
        await publishCivicNotification({
          userId: ctx.user.id,
          notificationType: "participation_response_receipt",
          title: "Your participation response was received",
          body: `Your response to “${consultation.title}” has been recorded.`,
          entityType: "consultation",
          entityId: String(consultation.id),
        });
      }

      return responseId;
    }),

  getMyReceipt: protectedProcedure
    .input(z.object({ responseId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [response] = await db
        .select()
        .from(participationResponses)
        .where(and(eq(participationResponses.id, input.responseId), eq(participationResponses.respondentId, ctx.user.id)))
        .limit(1);

      if (!response) throw new TRPCError({ code: "NOT_FOUND" });

      const [receipt] = await db.select().from(responseReceipts).where(eq(responseReceipts.responseId, response.id)).limit(1);
      return receipt;
    }),

  createPulse: protectedProcedure
    .input(z.object({
      title: z.string(),
      slug: z.string(),
      description: z.string().optional(),
      collectionWindowEnd: z.string().optional(),
      isAnonymousAllowed: z.boolean().default(true),
      privacyNoticeText: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [result] = await db.insert(consultations).values({
        ...input,
        creatorId: ctx.user.id,
        mode: "community_pulse",
        status: "draft",
        collectionWindowEnd: input.collectionWindowEnd ? new Date(input.collectionWindowEnd) : null
      }).returning();

      return { id: result.id };
    }),

  updatePulse: protectedProcedure
    .input(z.object({
      id: z.number(),
      data: z.any()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [existing] = await db.select().from(consultations).where(eq(consultations.id, input.id)).limit(1);
      if (!existing || existing.creatorId !== ctx.user.id || existing.status !== "draft") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      await db.update(consultations).set(input.data).where(eq(consultations.id, input.id));
      return { success: true };
    }),

  openPulse: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [opened] = await db.update(consultations).set({
        status: "open",
        collectionWindowStart: new Date()
      }).where(and(eq(consultations.id, input.id), eq(consultations.creatorId, ctx.user.id)))
        .returning();

      if (opened) {
        dispatchRealtimeFeedEvent("pulses", {
          id: opened.id,
          title: opened.title,
          createdAt: new Date(),
        });
      }

      return { success: true };
    }),

  closePulse: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(consultations).set({ status: "closed" }).where(and(eq(consultations.id, input.id), eq(consultations.creatorId, ctx.user.id)));
      return { success: true };
    }),

  getAggregateResults: publicProcedure
    .input(z.object({ consultationId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [publication] = await db
        .select()
        .from(aggregatePublications)
        .where(eq(aggregatePublications.consultationId, input.consultationId))
        .limit(1);

      return publication || null;
    }),

  adminPublishAggregate: adminProcedure
    .input(z.object({ consultationId: z.number(), aggregateJson: z.any(), methodologyNotes: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [respCount] = await db.select({ value: count() }).from(participationResponses).where(eq(participationResponses.consultationId, input.consultationId));

      await db.insert(aggregatePublications).values({
        consultationId: input.consultationId,
        aggregateJson: input.aggregateJson,
        responseCount: respCount?.value || 0,
        methodologyNotes: input.methodologyNotes,
        publishedBy: ctx.user.id
      });

      return { success: true };
    }),

  reportContent: protectedProcedure
    .input(z.object({ consultationId: z.number(), reportType: z.string(), description: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(moderationReports).values({
        consultationId: input.consultationId,
        reportedBy: ctx.user.id,
        reportType: input.reportType as any,
        description: input.description,
        status: "open"
      });

      return { success: true };
    }),

  adminModerationQueue: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(moderationReports).where(eq(moderationReports.status, "open")).orderBy(desc(moderationReports.createdAt));
  }),

  adminCreateOfficialConsultation: adminProcedure
    .input(z.object({
      title: z.string(),
      description: z.string().optional(),
      verifiedIssuerId: z.number(),
      verifiedIssuerName: z.string(),
      mandateSource: z.string(),
      officialMandateUrl: z.string().optional(),
      governanceApprovalRef: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const slug = input.title.toLowerCase().replace(/ /g, "-") + "-" + Date.now();
      const [result] = await db.insert(consultations).values({
        ...input,
        slug,
        creatorId: ctx.user.id,
        mode: "official_consultation",
        status: "draft"
      } as any).returning();
      return { id: result.id };
    }),

  adminOpenOfficialConsultation: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(consultations).set({
        status: "open",
        collectionWindowStart: new Date()
      }).where(eq(consultations.id, input.id));
      
      await db.insert(consultationAuditEvents).values({
        consultationId: input.id,
        actorId: ctx.user.id,
        eventType: "open_official_consultation"
      } as any);
      
      return { success: true };
    }),

  submitOfficialResponse: protectedProcedure
    .input(z.object({
      consultationId: z.number(),
      consentGiven: z.boolean(),
      answers: z.array(z.object({
        questionId: z.number(),
        answerText: z.string().optional(),
        answerChoicesJson: z.any().optional()
      }))
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      if (!input.consentGiven) throw new TRPCError({ code: "BAD_REQUEST", message: "Consent required" });

      // Wrapped in a transaction (previously three separate awaited
      // writes) so a mid-write crash can no longer leave an orphaned
      // response with partial answers and no receipt. Answers are batch-
      // inserted in one statement instead of one round-trip per answer.
      const { receiptCode } = await db.transaction(async (tx) => {
        const [result] = await tx.insert(participationResponses).values({
          consultationId: input.consultationId,
          respondentId: ctx.user.id,
          consentGiven: true,
          isAnonymous: false
        } as any).returning();

        const responseId = result.id;
        if (input.answers.length > 0) {
          await tx.insert(responseAnswers).values(
            input.answers.map((ans) => ({
              responseId,
              questionId: ans.questionId,
              answerText: ans.answerText,
              answerChoicesJson: ans.answerChoicesJson
            } as any))
          );
        }

        const receiptCode = `OFFICIAL-${responseId}-${Math.random().toString(36).substring(7).toUpperCase()}`;
        await tx.insert(responseReceipts).values({
          responseId,
          receiptCode,
          issuedAt: new Date()
        } as any);

        return { receiptCode };
      });
      return { receiptCode };
    }),

  adminCloseOfficialConsultation: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(consultations).set({
        status: "closed",
        collectionWindowEnd: new Date()
      }).where(eq(consultations.id, input.id));
      await db.insert(consultationAuditEvents).values({
        consultationId: input.id,
        actorId: ctx.user.id,
        eventType: "close_official_consultation"
      } as any);
      return { success: true };
    }),

  adminRecordOfflineEntry: adminProcedure
    .input(z.object({
      consultationId: z.number(),
      respondentReference: z.string().optional(),
      provenanceNote: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const { offlineResponseRecords } = await import("../../drizzle/schema");
      await db.insert(offlineResponseRecords).values({
        ...input,
        enteredByUserId: ctx.user.id
      } as any);
      return { success: true };
    }),

  adminGetConsultationAudit: adminProcedure
    .input(z.object({ consultationId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(consultationAuditEvents).where(eq(consultationAuditEvents.consultationId, input.consultationId)).orderBy(desc(consultationAuditEvents.createdAt));
    }),

  adminListConsultations: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(consultations).orderBy(desc(consultations.createdAt));
  }),
});
