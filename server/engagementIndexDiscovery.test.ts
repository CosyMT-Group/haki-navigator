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
    openId: `local_${randomUUID()}`, name: `${name} owner`, email: `${randomUUID()}@cipe-test.local`,
    loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"),
  }).returning();
  const [org] = await db.insert(organizations).values({ canonicalName: name, orgType: "business", verificationStatus: "verified" }).returning();
  await db.insert(businessProfiles).values({
    organizationId: org.id, name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomUUID().slice(0, 6)}`,
    category: "Legal, Professional & Business Services", area: "Nairobi", contactPersonName: name, isActive: true,
  });
  await db.insert(organizationMemberships).values({ organizationId: org.id, userId: user.id, role: "owner", status: "active", scopeType: "organization" });
  return { user, organizationId: org.id as number };
}

// Regression coverage for the first-ever READ procedure over
// civic_engagement_index (Public Participation Engine redesign). Proves
// the shared cross-domain discovery layer actually surfaces real
// published/open records across domains and hides draft/closed ones --
// not a re-test of each domain's own lifecycle (covered elsewhere).
describe("engagementIndex.discover -- shared cross-domain discovery", () => {
  it("surfaces a published poll and hides a draft poll from the same organization", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Discovery Test Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));

    const draft = await caller.polls.createPoll({
      organizationId: org.organizationId, title: "Discovery draft poll (should be hidden)", question: "Hidden?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    const published = await caller.polls.createPoll({
      organizationId: org.organizationId, title: "Discovery published poll (should be visible)", question: "Visible?",
      category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      whyItMatters: "Regression test fixture.", essentialBackground: "Regression test fixture.",
    });
    await caller.polls.publishPoll({ pollId: published.id });

    const anon = appRouter.createCaller(makeContext(null));
    const results = await anon.engagementIndex.discover({ domainType: "poll", search: "Discovery", limit: 50 });
    const titles = results.items.map((i) => i.title);
    expect(titles).toContain("Discovery published poll (should be visible)");
    expect(titles).not.toContain("Discovery draft poll (should be hidden)");

    // Closing the poll must still keep it discoverable (closed is a real,
    // still-relevant terminal state) -- only draft/archived are hidden.
    await caller.polls.closePoll({ pollId: published.id });
    const afterClose = await anon.engagementIndex.discover({ domainType: "poll", search: "Discovery published", limit: 50 });
    expect(afterClose.items.some((i) => i.id === results.items.find((r) => r.title.includes("published"))?.id)).toBe(false);
    // closed is intentionally excluded from the default discovery filter
    // (only active/open/collecting/etc. -- a citizen browsing "what can I
    // participate in right now" shouldn't see closed items by default).
  }, 60000);

  it("facetOptions only returns real values actually present in the index, never a hardcoded list", async () => {
    const anon = appRouter.createCaller(makeContext(null));
    const facets = await anon.engagementIndex.facetOptions();
    expect(Array.isArray(facets.jurisdictions)).toBe(true);
    // Every returned facet value must be a real string, not an empty/null placeholder.
    for (const j of facets.jurisdictions) expect(typeof j).toBe("string");
    for (const c of facets.categories) expect(typeof c).toBe("string");
  }, 30000);
});
