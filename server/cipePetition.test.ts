import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, civicPetitions } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./_core/password";
import { randomUUID } from "crypto";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function makeCitizen(db: any, name: string, role: string = "user") {
  const [user] = await db.insert(users).values({
    openId: `local_${randomUUID()}`, name, email: `${randomUUID()}@cipe-test.local`,
    loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"), role,
  }).returning();
  return user;
}

// Regression coverage for the CIPE PETITION domain (migration 0081): the
// one domain where the initiator is a citizen, not an organization
// workspace member -- see scripts/test-cipe-petition-adversarial.ts for
// the direct-SQL, bypass-the-app database-level proof this file does not
// duplicate.
describe("CIPE PETITION -- citizen-initiated lifecycle and signature integrity", () => {
  it("any citizen (no organization membership at all) can create a petition -- unlike every other CIPE domain", async () => {
    const db = await getDb();
    const citizen = await makeCitizen(db, "Petition Citizen");
    const caller = appRouter.createCaller(makeContext(citizen));

    const petition = await caller.petitions.createPetition({
      title: "Fix the Riverside Drive potholes", summaryOfIssue: "Potholes have damaged many vehicles.",
      fullPetitionText: "We the undersigned petition the county to repair Riverside Drive within 60 days.",
      addressedToBody: "Nairobi City County Assembly", signatureThreshold: 3,
    });
    expect(petition.status).toBe("draft");
    expect(petition.initiatingCitizenUserId).toBe(citizen.id);
  }, 60000);

  it("petition content can be corrected while draft, but is frozen once collecting starts", async () => {
    const db = await getDb();
    const citizen = await makeCitizen(db, "Petition Freeze Citizen");
    const caller = appRouter.createCaller(makeContext(citizen));
    const petition = await caller.petitions.createPetition({
      title: "Freeze test petition", summaryOfIssue: "Summary of the issue for this test.", fullPetitionText: "Full petition text body for this regression test.",
      addressedToBody: "Test Body", signatureThreshold: 2,
    });

    const corrected = await caller.petitions.updatePetitionConfiguration({ petitionId: petition.id, reason: "typo fix", title: "Freeze test petition (corrected)" });
    expect(corrected.title).toBe("Freeze test petition (corrected)");

    const collecting = await caller.petitions.startCollecting({ petitionId: petition.id });
    expect(collecting.status).toBe("collecting");

    await expect(caller.petitions.updatePetitionConfiguration({ petitionId: petition.id, reason: "too late", title: "Should fail" }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
  }, 30000);

  it("a citizen cannot sign the same petition twice, and reaching the threshold transitions status automatically", async () => {
    const db = await getDb();
    const initiator = await makeCitizen(db, "Petition Threshold Initiator");
    const initiatorCaller = appRouter.createCaller(makeContext(initiator));
    const petition = await initiatorCaller.petitions.createPetition({
      title: "Threshold test petition", summaryOfIssue: "Summary of the issue for this test.", fullPetitionText: "Full petition text body for this regression test.",
      addressedToBody: "Test Body", signatureThreshold: 2,
    });
    await initiatorCaller.petitions.startCollecting({ petitionId: petition.id });

    const signer1 = await makeCitizen(db, "Signer One");
    const signer1Caller = appRouter.createCaller(makeContext(signer1));
    const first = await signer1Caller.petitions.signPetition({ petitionId: petition.id });
    expect(first.totalSignatures).toBe(1);

    await expect(signer1Caller.petitions.signPetition({ petitionId: petition.id })).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const signer2 = await makeCitizen(db, "Signer Two");
    const signer2Caller = appRouter.createCaller(makeContext(signer2));
    const second = await signer2Caller.petitions.signPetition({ petitionId: petition.id });
    expect(second.totalSignatures).toBe(2);

    const [afterThreshold] = await db.select({ status: civicPetitions.status }).from(civicPetitions).where(eq(civicPetitions.id, petition.id));
    expect(afterThreshold.status).toBe("threshold_met");

    // Only a HAKI platform admin may move it into the formal
    // submitted_to_body/responded governance sequence -- not even the
    // petition's own initiator.
    await expect(initiatorCaller.petitions.markSubmittedToBody({ petitionId: petition.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

    const [adminUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Petition admin", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"), role: "admin",
    }).returning();
    const adminCaller = appRouter.createCaller(makeContext(adminUser));
    const submitted = await adminCaller.petitions.markSubmittedToBody({ petitionId: petition.id });
    expect(submitted.status).toBe("submitted_to_body");

    const responded = await adminCaller.petitions.recordBodyResponse({ petitionId: petition.id, responseSummary: "The county has approved a repair budget." });
    expect(responded.status).toBe("responded");
    expect(responded.responseSummary).toBe("The county has approved a repair budget.");
  }, 30000);

  it("a citizen who did not initiate a petition cannot edit it or read its audit trail", async () => {
    const db = await getDb();
    const initiator = await makeCitizen(db, "Petition Isolation Initiator");
    const outsider = await makeCitizen(db, "Petition Isolation Outsider");
    const initiatorCaller = appRouter.createCaller(makeContext(initiator));
    const outsiderCaller = appRouter.createCaller(makeContext(outsider));

    const petition = await initiatorCaller.petitions.createPetition({
      title: "Isolation test petition", summaryOfIssue: "Summary of the issue for this test.", fullPetitionText: "Full petition text body for this regression test.",
      addressedToBody: "Test Body", signatureThreshold: 5,
    });

    await expect(outsiderCaller.petitions.updatePetitionConfiguration({ petitionId: petition.id, reason: "hostile", title: "Hijacked" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(outsiderCaller.petitions.getPetitionAuditTrail({ petitionId: petition.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);
});
