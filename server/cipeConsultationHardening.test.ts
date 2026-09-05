import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { organizations, businessProfiles, organizationMemberships, users, consultations } from "../drizzle/schema";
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

async function makeTestOrgWithOwner(db: any, name: string) {
  const [user] = await db.insert(users).values({
    openId: `local_${randomUUID()}`,
    name: `${name} owner`,
    email: `${randomUUID()}@cipe-test.local`,
    loginMethod: "password",
    passwordHash: await hashPassword("Test-password-123!"),
  }).returning();
  const [org] = await db.insert(organizations).values({ canonicalName: name, orgType: "government" }).returning();
  await db.insert(businessProfiles).values({
    organizationId: org.id, name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomUUID().slice(0, 6)}`,
    category: "Government & Public Institutions", area: "Nairobi", contactPersonName: name, isActive: true,
  });
  await db.insert(organizationMemberships).values({ organizationId: org.id, userId: user.id, role: "owner", status: "active", scopeType: "organization" });
  return { user, organizationId: org.id as number };
}

// Regression coverage for the CIPE CONSULTATION hardening pass (migration
// 0079): the same org-workspace/immutability treatment migration 0075 gave
// POLL, applied to the pre-existing consultations/cipe_memoranda/
// participation_responses family. See scripts/test-cipe-consultation-
// adversarial.ts for the direct-SQL, bypass-the-app database-level proof
// this file does not duplicate.
describe("CIPE CONSULTATION -- application-layer authorization", () => {
  it("an editor-rank creator can create and configure a consultation but cannot open it -- only an admin/owner-rank member can", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Consultation Approval Org ${randomUUID().slice(0, 6)}`);

    const [editorUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Editor creator", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"),
    }).returning();
    await db.insert(organizationMemberships).values({ organizationId: org.organizationId, userId: editorUser.id, role: "editor", status: "active", scopeType: "organization" });
    const editorCaller = appRouter.createCaller(makeContext(editorUser));

    const created = await editorCaller.participation.adminCreateOfficialConsultation({
      title: "Editor-drafted consultation", verifiedIssuerId: 1, verifiedIssuerName: org.organizationId.toString(),
      mandateSource: "Test mandate", governanceApprovalRef: "REF-1", organizationId: org.organizationId,
    });
    expect(created.id).toBeTruthy();

    // Editor cannot open it -- opening requires admin rank, and the
    // governanceApprovalRef alone is not enough without dataGovernanceApprovedAt.
    await expect(editorCaller.participation.adminOpenOfficialConsultation({ id: created.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Even the owner cannot open it yet -- dataGovernanceApprovedAt was never recorded.
    const ownerCaller = appRouter.createCaller(makeContext(org.user));
    await expect(ownerCaller.participation.adminOpenOfficialConsultation({ id: created.id })).rejects.toMatchObject({ code: "BAD_REQUEST" });

    // Record governance approval directly (no dedicated procedure for this
    // yet -- a real HAKI governance-review step outside this test's scope),
    // then the owner (admin-rank-or-above) can open it.
    await db.update(consultations).set({ dataGovernanceApprovedAt: new Date(), dataGovernanceApprovedBy: org.user.id }).where(eq(consultations.id, created.id));
    const opened = await ownerCaller.participation.adminOpenOfficialConsultation({ id: created.id });
    expect(opened.success).toBe(true);
  }, 60000);

  it("a consultation with no owning organization can only be managed by a HAKI platform admin", async () => {
    const db = await getDb();
    const [regularUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Regular user", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"),
    }).returning();
    const regularCaller = appRouter.createCaller(makeContext(regularUser));

    await expect(regularCaller.participation.adminCreateOfficialConsultation({
      title: "No-org consultation attempt", verifiedIssuerId: 1, verifiedIssuerName: "Test Issuer",
      mandateSource: "Test mandate", governanceApprovalRef: "REF-2",
    })).rejects.toMatchObject({ code: "FORBIDDEN" });

    const [adminUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Platform admin", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"), role: "admin",
    }).returning();
    const adminCaller = appRouter.createCaller(makeContext(adminUser));
    const created = await adminCaller.participation.adminCreateOfficialConsultation({
      title: "Legit no-org consultation", verifiedIssuerId: 1, verifiedIssuerName: "Test Issuer",
      mandateSource: "Test mandate", governanceApprovalRef: "REF-3",
    });
    expect(created.id).toBeTruthy();

    // And a regular, non-admin user still cannot manage it after the fact.
    await expect(regularCaller.participation.adminGetConsultationAudit({ consultationId: created.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);

  it("an organization cannot open, close, or read the audit trail of another organization's consultation", async () => {
    const db = await getDb();
    const a = await makeTestOrgWithOwner(db, `Consultation Org A ${randomUUID().slice(0, 6)}`);
    const b = await makeTestOrgWithOwner(db, `Consultation Org B ${randomUUID().slice(0, 6)}`);
    const callerA = appRouter.createCaller(makeContext(a.user));
    const callerB = appRouter.createCaller(makeContext(b.user));

    const bConsultation = await callerB.participation.adminCreateOfficialConsultation({
      title: "Org B's own consultation", verifiedIssuerId: 1, verifiedIssuerName: "Org B",
      mandateSource: "Test mandate", governanceApprovalRef: "REF-4", organizationId: b.organizationId,
    });

    await expect(callerA.participation.adminOpenOfficialConsultation({ id: bConsultation.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.participation.adminCloseOfficialConsultation({ id: bConsultation.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.participation.adminGetConsultationAudit({ consultationId: bConsultation.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.participation.updateOfficialConsultation({ id: bConsultation.id, reason: "hostile", title: "Hijacked" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);

  it("submitOfficialResponse rejects submission when the consultation is not open (draft/closed)", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Consultation Status Gate Org ${randomUUID().slice(0, 6)}`);
    const ownerCaller = appRouter.createCaller(makeContext(org.user));
    const created = await ownerCaller.participation.adminCreateOfficialConsultation({
      title: "Status-gate test consultation", verifiedIssuerId: 1, verifiedIssuerName: "Test Issuer",
      mandateSource: "Test mandate", governanceApprovalRef: "REF-5", organizationId: org.organizationId,
    });

    const citizenCaller = appRouter.createCaller(makeContext(org.user));
    await expect(citizenCaller.participation.submitOfficialResponse({ consultationId: created.id, consentGiven: true, answers: [] }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
  }, 30000);
});
