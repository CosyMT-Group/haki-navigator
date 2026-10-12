import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { consultations } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

function makeCitizenContext(): TrpcContext {
  return {
    user: undefined,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing -- wrong database.");

  const [target] = await db.select({ id: consultations.id }).from(consultations).where(eq(consultations.slug, "division-of-revenue-bill-2026")).limit(1);
  if (!target) throw new Error("Consultation not found");

  const ctx = makeCitizenContext();
  const caller = appRouter.createCaller(ctx);

  // Real OTP request/confirm, same as the live modal -- a fresh test ID not previously used on this consultation.
  const otpReq = await caller.cipe.requestIdentityOtp({
    nationalId: "44556677",
    phoneNumber: "+254722334455",
    consultationId: target.id,
  });
  console.log("OTP requested:", { verificationId: otpReq.verificationId, maskedPhone: otpReq.maskedPhone, maskedId: otpReq.maskedNationalId, otpCode: otpReq.otpCode });

  const otpConfirm = await caller.cipe.confirmIdentityOtp({
    verificationId: otpReq.verificationId,
    otpCode: otpReq.otpCode!,
    consultationId: target.id,
  });
  console.log("OTP confirmed, verificationToken:", otpConfirm.verificationToken.slice(0, 16) + "...");

  const result = await caller.participation.submitResponse({
    consultationId: target.id,
    isAnonymous: false,
    consentGiven: true,
    verificationToken: otpConfirm.verificationToken,
    verificationId: otpReq.verificationId,
    answers: [
      { questionId: 1, answerText: "support" },
      { questionId: 2, answerText: "citizen" },
      { questionId: 3, answerText: "Nairobi" },
      { questionId: 4, answerText: "Script-verified test of the participation_responses schema fix." },
      { questionId: 5, answerText: "mostly" },
      { questionId: 6, answerChoicesJson: ["General Public"] },
      { questionId: 7, answerChoicesJson: ["Informal Sector Workers"] },
      { questionId: 8, answerChoicesJson: ["Transparency & Anti-Corruption"] },
      { questionId: 9, answerChoicesJson: ["Increase Operational & Financial Transparency"] },
    ],
  });
  console.log("SUBMIT SUCCEEDED:", JSON.stringify(result, null, 2));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
