import { afterAll, describe, expect, it } from "vitest";
import express from "express";
import { createServer } from "http";
import { registerUssdGateway } from "./_core/ussdGateway";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { organizations, businessProfiles, organizationMemberships, users } from "../drizzle/schema";
import { randomUUID } from "crypto";
import { hashPassword } from "./_core/password";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function makeTestOrgWithOwner(db: any, name: string) {
  const [user] = await db.insert(users).values({
    openId: `local_${randomUUID()}`, name: `${name} owner`, email: `${randomUUID()}@cipe-ussd-test.local`,
    loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"),
  }).returning();
  const [org] = await db.insert(organizations).values({ canonicalName: name, orgType: "business" }).returning();
  await db.insert(businessProfiles).values({
    organizationId: org.id, name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomUUID().slice(0, 6)}`,
    category: "Legal, Professional & Business Services", area: "Nairobi", contactPersonName: name, isActive: true,
  });
  await db.insert(organizationMemberships).values({ organizationId: org.id, userId: user.id, role: "owner", status: "active", scopeType: "organization" });
  return { user, organizationId: org.id as number };
}

// Regression coverage for the CIPE multi-channel mandate: "the poll
// displayed on the website must be the SAME poll available through USSD."
// Drives a real HTTP request through the exact 5-screen server-side-
// session USSD flow implemented in server/_core/ussdGateway.ts (root menu
// -> topic/project menu -> question/poll menu -> answer-option menu ->
// submit), matching the standard Africa's Talking-style aggregator
// contract, then confirms the resulting response row lands in the exact
// same civic_poll_responses table a web vote would use.
describe("CIPE USSD gateway — real HTTP session flow, same data pipeline as web", () => {
  let server: ReturnType<typeof createServer>;
  let baseUrl: string;

  it("drives root menu -> topic -> question -> option -> submit through the real CON/END contract", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `USSD Test Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));

    const project = await caller.polls.createResearchProject({
      organizationId: org.organizationId, title: "USSD Test Project", topicSlug: "ussd-test-topic",
    });
    await caller.polls.publishResearchProject({ researchProjectId: project.id });
    const poll = await caller.polls.createPoll({
      organizationId: org.organizationId, researchProjectId: project.id,
      title: "USSD test poll", question: "Does the USSD flow reach this exact poll?",
      category: "Testing", options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    await caller.polls.publishPoll({ pollId: poll.id });

    const app = express();
    registerUssdGateway(app);
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Failed to bind test server");
    baseUrl = `http://127.0.0.1:${address.port}`;

    const sessionId = `ussd-test-session-${randomUUID().slice(0, 8)}`;
    const post = (text: string) =>
      fetch(`${baseUrl}/api/ussd/cipe`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ sessionId, serviceCode: "*777#", phoneNumber: "+254700000000", text }),
      }).then((r) => r.text());

    // Screen 1: root menu.
    const root = await post("");
    expect(root.startsWith("CON")).toBe(true);
    expect(root).toContain("National Research Polls");

    // Screen 2: select "1" -> list published topics, must include ours.
    const topics = await post("1");
    expect(topics.startsWith("CON")).toBe(true);
    expect(topics).toContain("USSD Test Project");
    const topicLine = topics.split("\n").find((l) => l.includes("USSD Test Project"));
    const topicOption = topicLine?.match(/^(\d+)\./)?.[1];
    expect(topicOption).toBeTruthy();

    // Screen 3: topic selected -> list its questions. The gateway
    // truncates long labels to fit a real USSD screen width, so match a
    // short, truncation-safe prefix rather than the full question text.
    const questions = await post(`1*${topicOption}`);
    expect(questions.startsWith("CON")).toBe(true);
    expect(questions).toContain("Does the USSD flow reach");

    // Screen 4: question selected -> list its answer options.
    const options = await post(`1*${topicOption}*1`);
    expect(options.startsWith("CON")).toBe(true);
    expect(options).toContain("Yes");
    expect(options).toContain("No");

    // Screen 5: submit -- must END with a real receipt.
    const submitted = await post(`1*${topicOption}*1*1`);
    expect(submitted.startsWith("END")).toBe(true);
    expect(submitted).toContain("Receipt:");

    // The resulting response is the SAME data a web vote would produce,
    // just tagged with its real channel of origin.
    const { sql } = await import("drizzle-orm");
    const [{ n }] = ((await db.execute(
      sql`SELECT count(*)::int AS n FROM civic_poll_responses WHERE "pollId" = ${poll.id} AND "submissionChannel" = 'ussd';`
    )) as any).rows;
    expect(n).toBe(1);
  }, 90000);

  it("fails cleanly (END, not a crash) on an invalid menu selection", async () => {
    const app2 = express();
    registerUssdGateway(app2);
    const server2 = createServer(app2);
    await new Promise<void>((resolve) => server2.listen(0, "127.0.0.1", resolve));
    const address2 = server2.address();
    if (!address2 || typeof address2 === "string") throw new Error("Failed to bind test server");
    const baseUrl2 = `http://127.0.0.1:${address2.port}`;
    const sessionId2 = `ussd-invalid-session-${randomUUID().slice(0, 8)}`;

    const res = await fetch(`${baseUrl2}/api/ussd/cipe`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ sessionId: sessionId2, serviceCode: "*777#", phoneNumber: "+254700000001", text: "9" }),
    }).then((r) => r.text());
    expect(res.startsWith("END")).toBe(true);
    await new Promise<void>((resolve) => server2.close(() => resolve()));
  }, 30000);

  afterAll(async () => {
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  });
});
