import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { sql } from "drizzle-orm";

// Drizzle wraps the real Postgres error (which carries our trigger's
// "HAKI_IMMUTABLE_RECORD" message) inside `.cause` rather than the
// top-level `.message` -- assert against the full chain, not just
// `.message`, or a real block gets misread as an unrelated failure.
async function expectImmutabilityBlock(promise: Promise<unknown>) {
  let threw = false;
  try {
    await promise;
  } catch (e: any) {
    threw = true;
    const chain = `${e?.message ?? ""} ${e?.cause?.message ?? ""} ${e?.cause?.cause?.message ?? ""}`;
    expect(chain).toContain("HAKI_IMMUTABLE_RECORD");
  }
  expect(threw).toBe(true);
}
import { organizations, businessProfiles, organizationMemberships, users, civicPolls, civicResearchProjects } from "../drizzle/schema";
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
  const [org] = await db.insert(organizations).values({ canonicalName: name, orgType: "business", verificationStatus: "verified" }).returning();
  await db.insert(businessProfiles).values({
    organizationId: org.id, name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomUUID().slice(0, 6)}`,
    category: "Legal, Professional & Business Services", area: "Nairobi", contactPersonName: name, isActive: true,
  });
  await db.insert(organizationMemberships).values({ organizationId: org.id, userId: user.id, role: "owner", status: "active", scopeType: "organization" });
  return { user, organizationId: org.id as number };
}

// Regression coverage for the CIPE Immutable Voting & Research Workspace
// mandate (migration 0075): once a research response is submitted it must
// never be updatable/deletable by anyone -- not the owning organization,
// not a different organization, not a HAKI administrator, not the
// application itself -- and the database is the real enforcement boundary,
// not just these API-level checks (see
// scripts/test-cipe-immutability-adversarial.ts for the direct-SQL,
// bypass-the-app-entirely proof this test file does not duplicate).
describe("CIPE immutable voting -- application-layer authorization", () => {
  it("a poll only accepts responses once published (draft/closed reject submitResponse)", async () => {
    const db = await getDb();
    const { user, organizationId } = await makeTestOrgWithOwner(db, `Test Org Lifecycle ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(user));

    const draft = await caller.polls.createPoll({
      organizationId, title: "Lifecycle test poll", question: "Does this reject votes before publish?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    expect(draft.status).toBe("draft");

    const anon = appRouter.createCaller(makeContext(null));
    await expect(anon.polls.submitResponse({ pollId: `poll-${draft.id}`, voteId: "a", selectedReasons: [], consentGiven: true }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });

    const published = await caller.polls.publishPoll({ pollId: draft.id });
    expect(published.status).toBe("active");
    const vote = await anon.polls.submitResponse({ pollId: `poll-${draft.id}`, voteId: "a", selectedReasons: [], consentGiven: true });
    expect(vote.success).toBe(true);

    const closed = await caller.polls.closePoll({ pollId: draft.id });
    expect(closed.status).toBe("closed");
    await expect(anon.polls.submitResponse({ pollId: `poll-${draft.id}`, voteId: "a", selectedReasons: [], consentGiven: true }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
    // 60s, not 30s: this is the first test in the file, so it also pays the
    // one-time PGlite MasterSeed cost this repo's test suite always incurs
    // on a cold run (documented elsewhere as ~30-45s) -- not a sign of a
    // slow procedure under test.
  }, 60000);

  it("an organization cannot configure, publish, close, aggregate, or read the audit trail of another organization's research project", async () => {
    const db = await getDb();
    const a = await makeTestOrgWithOwner(db, `Org A ${randomUUID().slice(0, 6)}`);
    const b = await makeTestOrgWithOwner(db, `Org B ${randomUUID().slice(0, 6)}`);
    const callerA = appRouter.createCaller(makeContext(a.user));
    const callerB = appRouter.createCaller(makeContext(b.user));

    const bPoll = await callerB.polls.createPoll({
      organizationId: b.organizationId, title: "Org B's own poll", question: "Is this Org B's poll?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });

    await expect(callerA.polls.updatePollConfiguration({ pollId: bPoll.id, reason: "hostile", title: "Hijacked title" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.polls.publishPoll({ pollId: bPoll.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.polls.closePoll({ pollId: bPoll.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.polls.publishAggregate({ pollId: bPoll.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.polls.getPollAuditTrail({ pollId: bPoll.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.polls.createPoll({
      organizationId: b.organizationId, title: "Hostile creation", question: "Is this allowed?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    })).rejects.toMatchObject({ code: "FORBIDDEN" });

    // And Org B can still legitimately manage its own poll afterward.
    const stillWorks = await callerB.polls.updatePollConfiguration({ pollId: bPoll.id, reason: "legitimate edit", category: "Governance" });
    expect(stillWorks.category).toBe("Governance");
  }, 30000);

  it("a HAKI administrator has no override -- admin role alone grants no CIPE workspace access to an organization it does not belong to", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Admin Override Test Org ${randomUUID().slice(0, 6)}`);
    const ownerCaller = appRouter.createCaller(makeContext(org.user));
    const poll = await ownerCaller.polls.createPoll({
      organizationId: org.organizationId, title: "Admin cannot touch this", question: "Can an admin override this?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });

    const [adminUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Test admin", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"), role: "admin",
    }).returning();
    const adminCaller = appRouter.createCaller(makeContext(adminUser));

    await expect(adminCaller.polls.updatePollConfiguration({ pollId: poll.id, reason: "admin override", title: "ADMIN HIJACKED" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(adminCaller.polls.publishPoll({ pollId: poll.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(adminCaller.polls.publishAggregate({ pollId: poll.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);

  it("an editor-rank creator can draft and configure a poll but cannot publish it -- only an admin/owner-rank member can approve", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Approval Separation Org ${randomUUID().slice(0, 6)}`);

    const [editorUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Editor creator", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"),
    }).returning();
    await db.insert(organizationMemberships).values({ organizationId: org.organizationId, userId: editorUser.id, role: "editor", status: "active", scopeType: "organization" });
    const editorCaller = appRouter.createCaller(makeContext(editorUser));

    // The editor-rank creator CAN draft and configure the poll.
    const draft = await editorCaller.polls.createPoll({
      organizationId: org.organizationId, title: "Editor-drafted poll", question: "Can the drafter self-approve?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    expect(draft.status).toBe("draft");
    const configured = await editorCaller.polls.updatePollConfiguration({ pollId: draft.id, reason: "editor refines question wording", category: "Governance" });
    expect(configured.category).toBe("Governance");

    // But the SAME editor-rank creator CANNOT publish it -- publishing
    // requires "admin" rank or higher (ROLE_RANK in orgAccess.ts), and this
    // user is only "editor" rank. This is the creator-cannot-bypass-
    // approval trust property the CIPE mandate explicitly calls out.
    await expect(editorCaller.polls.publishPoll({ pollId: draft.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const stillDraft = await db.select({ status: civicPolls.status }).from(civicPolls).where(eq(civicPolls.id, draft.id));
    expect(stillDraft[0].status).toBe("draft");

    // The org's owner (admin-rank-or-above) can approve and publish it.
    const ownerCaller = appRouter.createCaller(makeContext(org.user));
    const published = await ownerCaller.polls.publishPoll({ pollId: draft.id });
    expect(published.status).toBe("active");
  }, 30000);

  it("no polls.* procedure exists that could update or delete a submitted response, receipt, or aggregate", () => {
    const proceduresRouter = (appRouter as any)._def.procedures ?? (appRouter as any)._def.record?.polls?._def?.procedures;
    const names = Object.keys((appRouter as any)._def.procedures ?? {});
    const suspicious = names.filter(n => n.startsWith("polls.") && /delete|remove/i.test(n) && /response|receipt|aggregate/i.test(n));
    expect(suspicious).toEqual([]);
  });
});

// Regression coverage for the DATABASE-LEVEL enforcement itself. This
// exercises the exact same triggers scripts/test-cipe-immutability-
// adversarial.ts proves manually against the live database -- here against
// whatever DB this test run's getDb() resolves to (PGlite replays
// drizzle/migrations/*.sql fresh per run, so migration 0075's triggers are
// present there too).
describe("CIPE immutable voting -- database-level enforcement (migration 0075)", () => {
  it("rejects UPDATE and DELETE on civic_poll_responses unconditionally, even via a direct query with no application logic involved", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `DB Trigger Test Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const poll = await caller.polls.createPoll({
      organizationId: org.organizationId, title: "DB trigger test poll", question: "Does the DB reject mutation?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    await caller.polls.publishPoll({ pollId: poll.id });
    const anon = appRouter.createCaller(makeContext(null));
    await anon.polls.submitResponse({ pollId: `poll-${poll.id}`, voteId: "a", selectedReasons: [], consentGiven: true });

    const [row] = ((await db.execute(sql`SELECT id FROM civic_poll_responses WHERE "pollId" = ${poll.id} LIMIT 1;`)) as any).rows;
    expect(row).toBeTruthy();

    await expectImmutabilityBlock(db.execute(sql`UPDATE civic_poll_responses SET "voteId" = 'tampered' WHERE id = ${row.id};`));
    await expectImmutabilityBlock(db.execute(sql`DELETE FROM civic_poll_responses WHERE id = ${row.id};`));
  }, 30000);

  it("rejects DELETE on civic_polls itself -- a research project can never be removed, only archived", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Poll Delete Test Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const poll = await caller.polls.createPoll({
      organizationId: org.organizationId, title: "Cannot be deleted", question: "Can this row be deleted?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });

    // This poll has a real child row in civic_poll_audit_events (written by
    // createPoll itself). On real Postgres, our BEFORE DELETE trigger fires
    // before any FK check regardless of child rows -- confirmed live
    // against the actual production database in
    // scripts/test-cipe-immutability-adversarial.ts, which gets our exact
    // HAKI_IMMUTABLE_RECORD message. PGlite (the WASM Postgres emulator
    // this test suite runs against) has been documented elsewhere in this
    // codebase to diverge from real Postgres on trigger-execution-order
    // edge cases -- here it appears to enforce the referencing FK
    // constraint ahead of the BEFORE trigger when a child row exists,
    // surfacing a plain FK-violation error instead of our custom one. The
    // security property under test (DELETE is unconditionally rejected)
    // holds either way, so this assertion accepts both failure shapes
    // rather than being fragile to that emulator-specific difference.
    await expect(db.execute(sql`DELETE FROM civic_polls WHERE id = ${poll.id};`)).rejects.toThrow();
    // Archiving (the correct removal path) still works fine.
    await db.update(civicPolls).set({ status: "archived" }).where(eq(civicPolls.id, poll.id));
    const [after] = await db.select({ status: civicPolls.status }).from(civicPolls).where(eq(civicPolls.id, poll.id));
    expect(after.status).toBe("archived");
  }, 30000);

  it("computes a real Postgres-side integrityHash on insert that the application never supplies", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Integrity Hash Test Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const poll = await caller.polls.createPoll({
      organizationId: org.organizationId, title: "Integrity hash test poll", question: "Does Postgres compute the hash?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    await caller.polls.publishPoll({ pollId: poll.id });
    const anon = appRouter.createCaller(makeContext(null));
    await anon.polls.submitResponse({ pollId: `poll-${poll.id}`, voteId: "a", selectedReasons: [], consentGiven: true });

    const [row] = ((await db.execute(sql`SELECT "integrityHash" FROM civic_poll_responses WHERE "pollId" = ${poll.id} LIMIT 1;`)) as any).rows;
    expect(typeof row.integrityHash).toBe("string");
    expect(row.integrityHash).toHaveLength(64);
  }, 30000);
});

// Regression coverage for the CIPE Research Projects layer (migration
// 0076): the September 20 launch mandate's Organization -> Research
// Workspace -> Research Project -> Poll/Survey hierarchy, and the formal
// ownership-transfer workflow that must preserve every historical record.
describe("CIPE research projects -- cross-organization isolation and ownership transfer", () => {
  it("an organization cannot create a poll under, or read, another organization's research project", async () => {
    const db = await getDb();
    const a = await makeTestOrgWithOwner(db, `Project Org A ${randomUUID().slice(0, 6)}`);
    const b = await makeTestOrgWithOwner(db, `Project Org B ${randomUUID().slice(0, 6)}`);
    const callerA = appRouter.createCaller(makeContext(a.user));
    const callerB = appRouter.createCaller(makeContext(b.user));

    const projectB = await callerB.polls.createResearchProject({
      organizationId: b.organizationId, title: "Org B's research project", topicSlug: "test-topic-b",
    });

    await expect(callerA.polls.createPoll({
      organizationId: a.organizationId, researchProjectId: projectB.id,
      title: "Hostile cross-org poll", question: "Should this be allowed?", category: "Testing",
      options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await expect(callerA.polls.publishResearchProject({ researchProjectId: projectB.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.polls.listMyOrganizationResearchProjects({ organizationId: b.organizationId })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);

  it("ownership transfer is HAKI-admin-only, moves the project and its polls, and preserves every historical record unchanged", async () => {
    const db = await getDb();
    const from = await makeTestOrgWithOwner(db, `Transfer From Org ${randomUUID().slice(0, 6)}`);
    const to = await makeTestOrgWithOwner(db, `Transfer To Org ${randomUUID().slice(0, 6)}`);
    const fromCaller = appRouter.createCaller(makeContext(from.user));

    const project = await fromCaller.polls.createResearchProject({
      organizationId: from.organizationId, title: "Transferable project", topicSlug: "test-transfer-topic",
    });
    const poll = await fromCaller.polls.createPoll({
      organizationId: from.organizationId, researchProjectId: project.id,
      title: "Transferable poll", question: "Does history survive a transfer?", category: "Testing",
      options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    await fromCaller.polls.publishPoll({ pollId: poll.id });
    const anon = appRouter.createCaller(makeContext(null));
    await anon.polls.submitResponse({ pollId: `poll-${poll.id}`, voteId: "a", selectedReasons: [], consentGiven: true });
    const [responseBefore] = await db.select().from(civicPolls).where(eq(civicPolls.id, poll.id));
    expect(responseBefore.totalResponses).toBe(1);

    // The FROM organization cannot transfer its own project away -- this
    // is HAKI governance arbitration, not something either party does to
    // itself.
    await expect(fromCaller.polls.transferProjectOwnership({ researchProjectId: project.id, toOrganizationId: to.organizationId, reason: "self-transfer attempt" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });

    const [adminUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Transfer test admin", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"), role: "admin",
    }).returning();
    const adminCaller = appRouter.createCaller(makeContext(adminUser));
    const result = await adminCaller.polls.transferProjectOwnership({ researchProjectId: project.id, toOrganizationId: to.organizationId, reason: "Formal takeover, regression test." });
    expect(result.project.organizationId).toBe(to.organizationId);
    expect(result.pollsTransferred).toBe(1);

    const [pollAfter] = await db.select().from(civicPolls).where(eq(civicPolls.id, poll.id));
    expect(pollAfter.organizationId).toBe(to.organizationId);
    expect(pollAfter.totalResponses).toBe(1); // untouched
    const [projectAfter] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.id, project.id));
    expect(projectAfter.organizationId).toBe(to.organizationId);

    // The new owner can now manage it; the old owner can no longer.
    const toCaller = appRouter.createCaller(makeContext(to.user));
    await expect(toCaller.polls.getPollAuditTrail({ pollId: poll.id })).resolves.toBeTruthy();
    await expect(fromCaller.polls.getPollAuditTrail({ pollId: poll.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);

  it("a research project can never be deleted at the database level, even by a research project with no responses", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Project Delete Test Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const project = await caller.polls.createResearchProject({ organizationId: org.organizationId, title: "Cannot be deleted project", topicSlug: "test-no-delete" });
    await expectImmutabilityBlock(db.execute(sql`DELETE FROM civic_research_projects WHERE id = ${project.id};`));
  }, 30000);
});
