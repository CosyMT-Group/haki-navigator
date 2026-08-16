import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { consultations, cipeDiscussions, cipeMemoranda, cipeAnalyticsDaily, cipeIdentityVerifications, participationResponses } from "../../drizzle/schema";
import { eq, and, desc, sql, count } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { invokeLLM } from "../_core/llm";
import crypto from "crypto";

const HASH_SALT = "HAKI_NAVIGATOR_CIPE_SALT_2026_KE";

function generateSha256(val: string): string {
  return crypto.createHash("sha256").update(val.trim().toUpperCase() + ":" + HASH_SALT).digest("hex");
}

function formatMaskedId(idStr: string): string {
  const clean = idStr.trim();
  if (clean.length <= 4) return "****" + clean;
  return "*".repeat(Math.max(4, clean.length - 4)) + clean.slice(-4);
}

function formatMaskedPhone(phoneStr: string): string {
  const digits = phoneStr.replace(/\D/g, "");
  if (digits.length <= 4) return "+254 ****" + digits;
  const last4 = digits.slice(-4);
  const first3 = digits.length >= 9 ? digits.substring(digits.length >= 12 ? 3 : 0, digits.length >= 12 ? 6 : 3) : "712";
  return `+254 ${first3}****${last4}`;
}

function unavailable(): never {
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "CIPE services are temporarily unavailable" });
}

export const cipeRouter = router({
  listConsultations: publicProcedure
    .input(z.object({ 
      category: z.string().optional(), 
      jurisdiction: z.string().optional(), 
      status: z.string().optional() 
    }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      try {
        const conditions: any[] = [];
        if (input?.category && input.category !== "all") conditions.push(eq(consultations.category, input.category));
        if (input?.jurisdiction && input.jurisdiction !== "all") conditions.push(eq(consultations.jurisdiction, input.jurisdiction));
        if (input?.status && input.status !== "all") conditions.push(eq(consultations.status, input.status));
        
        return await db.select().from(consultations).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(consultations.createdAt));
      } catch (error) {
        console.warn("[cipe.listConsultations] canonical DB error:", (error as Error).message);
        unavailable();
      }
    }),

  getConsultationBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      try {
        const [row] = await db.select().from(consultations).where(eq(consultations.slug, input.slug)).limit(1);
        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Consultation not found" });
        return row;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.warn("[cipe.getConsultationBySlug] canonical DB error:", (error as Error).message);
        unavailable();
      }
    }),

  verifyIdentity: publicProcedure
    .input(z.object({
      idNumber: z.string(),
      phoneNumber: z.string(),
      fullName: z.string(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();
      
      const idHash = generateSha256(input.idNumber);
      const phoneHash = generateSha256(input.phoneNumber);
      
      try {
        const [existing] = await db.select().from(cipeIdentityVerifications).where(eq(cipeIdentityVerifications.idNumberHash, idHash)).limit(1);
        
        if (existing) {
          return {
            verificationId: existing.id,
            maskedId: formatMaskedId(input.idNumber),
            maskedPhone: formatMaskedPhone(input.phoneNumber),
            status: "verified",
          };
        }

        const [created] = await db.insert(cipeIdentityVerifications).values({
          idNumberHash: idHash,
          phoneNumberHash: phoneHash,
          fullName: input.fullName,
          isVerified: true,
          verifiedAt: new Date(),
        }).returning({ id: cipeIdentityVerifications.id });

        return {
          verificationId: created.id,
          maskedId: formatMaskedId(input.idNumber),
          maskedPhone: formatMaskedPhone(input.phoneNumber),
          status: "verified",
        };
      } catch (error) {
        console.error("[cipe.verifyIdentity] error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Verification failed" });
      }
    }),

  submitMemorandum: publicProcedure
    .input(z.object({
      consultationId: z.number(),
      verificationId: z.number(),
      title: z.string(),
      content: z.string(),
      isAnonymous: z.boolean().default(false),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) unavailable();

      try {
        const [created] = await db.insert(cipeMemoranda).values({
          consultationId: input.consultationId,
          verificationId: input.verificationId,
          title: input.title,
          content: input.content,
          isAnonymous: input.isAnonymous,
          status: "pending_review",
        }).returning({ id: cipeMemoranda.id });

        await db.update(consultations)
          .set({ memorandaCount: sql`${consultations.memorandaCount} + 1` })
          .where(eq(consultations.id, input.consultationId));

        return { success: true, memorandumId: created.id };
      } catch (error) {
        console.error("[cipe.submitMemorandum] error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to submit memorandum" });
      }
    }),
});
