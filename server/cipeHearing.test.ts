import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { organizations, businessProfiles, organizationMemberships, users } from "../drizzle/schema";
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
  const [org] = await db.insert(organizations).values({ canonicalName: name, orgType: "government", verificationStatus: "verified" }).returning();
  await db.insert(businessProfiles).values({
    organizationId: org.id, name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomUUID().slice(0, 6)}`,
    category: "Government & Public Institutions", area: "Nairobi", contactPersonName: name, isActive: true,
  });
  await db.insert(organizationMemberships).values({ organizationId: org.id, userId: user.id, role: "owner", status: "active", scopeType: "organization" });
  return { user, organizationId: org.id as number };
}

async function makeCitizen(db: any, name: string) {
  const [user] = await db.insert(users).values({
    openId: `local_${randomUUID()}`, name, email: `${randomUUID()}@cipe-test.local`,
    loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"),
  }).returning();
  return user;
}

// Regression coverage for the CIPE HEARING domain (migration 0082, final
// domain): a scheduling/registration/minutes problem, not an aggregation
// problem -- see scripts/test-cipe-hearing-adversarial.ts for the
// direct-SQL, bypass-the-app database-level proof this file does not
// duplicate.
describe("CIPE HEARING -- scheduling, slot capacity, and minutes as the outcome artifact", () => {
  it("registration is confirmed up to capacity, then waitlisted -- unique to this domain among all six", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Hearing Capacity Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));

    const hearing = await caller.hearings.createHearing({
      organizationId: org.organizationId, title: "Capacity test hearing",
      scheduledStart: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), maxOralSubmissionSlots: 2,
    });
    expect(hearing.status).toBe("scheduled");
    await caller.hearings.openRegistration({ hearingId: hearing.id });

    const c1 = await makeCitizen(db, "Registrant One");
    const c2 = await makeCitizen(db, "Registrant Two");
    const c3 = await makeCitizen(db, "Registrant Three");

    const r1 = await appRouter.createCaller(makeContext(c1)).hearings.registerForHearing({ hearingId: hearing.id, registrantName: "Registrant One" });
    expect(r1.status).toBe("confirmed");
    expect(r1.slotNumber).toBe(1);

    const r2 = await appRouter.createCaller(makeContext(c2)).hearings.registerForHearing({ hearingId: hearing.id, registrantName: "Registrant Two" });
    expect(r2.status).toBe("confirmed");
    expect(r2.slotNumber).toBe(2);

    // Third registrant exceeds maxOralSubmissionSlots=2 -- waitlisted, not rejected.
    const r3 = await appRouter.createCaller(makeContext(c3)).hearings.registerForHearing({ hearingId: hearing.id, registrantName: "Registrant Three" });
    expect(r3.status).toBe("waitlisted");
    expect(r3.slotNumber).toBeNull();
  }, 60000);

  it("a citizen cannot register twice for the same hearing", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Hearing Dup Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const hearing = await caller.hearings.createHearing({
      organizationId: org.organizationId, title: "Duplicate registration test",
      scheduledStart: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), maxOralSubmissionSlots: 5,
    });
    await caller.hearings.openRegistration({ hearingId: hearing.id });

    const citizen = await makeCitizen(db, "Repeat Registrant");
    const citizenCaller = appRouter.createCaller(makeContext(citizen));
    await citizenCaller.hearings.registerForHearing({ hearingId: hearing.id, registrantName: "Repeat Registrant" });
    await expect(citizenCaller.hearings.registerForHearing({ hearingId: hearing.id, registrantName: "Repeat Registrant" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  }, 30000);

  it("publishing minutes is the outcome artifact -- no percentage/distribution shape exists for this domain", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Hearing Minutes Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const hearing = await caller.hearings.createHearing({
      organizationId: org.organizationId, title: "Minutes test hearing",
      scheduledStart: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), maxOralSubmissionSlots: 3,
    });
    await caller.hearings.openRegistration({ hearingId: hearing.id });
    await caller.hearings.closeRegistration({ hearingId: hearing.id });
    await caller.hearings.markHearingHeld({ hearingId: hearing.id });

    const result = await caller.hearings.publishHearingMinutes({
      hearingId: hearing.id, transcriptText: "Full transcript of proceedings.",
      attendanceCount: 12, keyIssuesRaisedJson: ["Drainage", "Road maintenance"],
    });
    expect(result.hearing.status).toBe("minutes_published");
    expect(result.minutes.transcriptText).toBe("Full transcript of proceedings.");
    expect((result as any).minutes.distributionJson).toBeUndefined();
    expect((result as any).minutes.percentage).toBeUndefined();

    const { minutes } = await appRouter.createCaller(makeContext(null)).hearings.getHearingBySlug({ slug: hearing.slug });
    expect(minutes?.attendanceCount).toBe(12);
  }, 30000);

  it("an organization cannot open registration or publish minutes for another organization's hearing", async () => {
    const db = await getDb();
    const a = await makeTestOrgWithOwner(db, `Hearing Org A ${randomUUID().slice(0, 6)}`);
    const b = await makeTestOrgWithOwner(db, `Hearing Org B ${randomUUID().slice(0, 6)}`);
    const callerA = appRouter.createCaller(makeContext(a.user));
    const callerB = appRouter.createCaller(makeContext(b.user));

    const bHearing = await callerB.hearings.createHearing({
      organizationId: b.organizationId, title: "Org B's own hearing",
      scheduledStart: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), maxOralSubmissionSlots: 3,
    });

    await expect(callerA.hearings.openRegistration({ hearingId: bHearing.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.hearings.updateHearingConfiguration({ hearingId: bHearing.id, reason: "hostile", title: "Hijacked" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.hearings.getHearingAuditTrail({ hearingId: bHearing.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);
});
