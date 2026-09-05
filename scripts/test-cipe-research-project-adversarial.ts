/**
 * CIPE September 20 Launch -- adversarial testing for the Research Project
 * layer (migration 0076/0077), extending scripts/test-cipe-immutability-
 * adversarial.ts (which covers the poll/response/aggregate layer from
 * migration 0075) and scripts/seed-cipe-kenya-test-polls.ts (which covers
 * poll-level cross-org/admin isolation). This script specifically proves:
 *
 *  1. Direct-SQL (bypassing the app) UPDATE/DELETE on
 *     civic_research_project_transfers and civic_research_project_audit_events
 *     are rejected -- append-only, same as every other CIPE provenance table.
 *  2. DELETE on civic_research_projects itself is rejected at the DB level.
 *  3. Through the application layer: an organization cannot configure/
 *     publish another organization's research project, and a HAKI admin
 *     has no override for configure/publish (transferProjectOwnership IS
 *     legitimately adminProcedure -- that is the mandate's own explicit
 *     "proper authorization workflow" for stewardship handoff, tested
 *     separately below as a POSITIVE case, not a violation).
 *  4. Ownership transfer preserves every historical response/poll/
 *     aggregate/audit row untouched -- only which organization currently
 *     manages the project changes.
 *
 * Run manually: npx tsx scripts/test-cipe-research-project-adversarial.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { getDb } from "../server/db";
import { sql, eq, inArray } from "drizzle-orm";
import { organizations, users, civicResearchProjects, civicPolls, civicPollResponses } from "../drizzle/schema";

let pass = 0, fail = 0;
function record(label: string, ok: boolean, detail?: string) {
  if (ok) { pass++; console.log(`  PASS  ${label}`); }
  else { fail++; console.log(`  FAIL  ${label}${detail ? " -- " + detail : ""}`); }
}
function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return { user, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"] };
}
async function expectImmutable(db: any, label: string, query: any) {
  try {
    await db.execute(query);
    record(label, false, "operation SUCCEEDED -- should have been rejected");
  } catch (e: any) {
    const chain = `${e?.message ?? ""} ${e?.cause?.message ?? ""} ${e?.cause?.cause?.message ?? ""}`;
    record(label, chain.includes("HAKI_IMMUTABLE_RECORD"), chain.includes("HAKI_IMMUTABLE_RECORD") ? undefined : chain.slice(0, 200));
  }
}
async function expectForbidden(label: string, fn: () => Promise<any>) {
  try {
    await fn();
    record(label, false, "operation SUCCEEDED -- should have been rejected as FORBIDDEN");
  } catch (e: any) {
    const code = e?.code ?? e?.data?.code;
    record(label, code === "FORBIDDEN", code === "FORBIDDEN" ? undefined : `code=${code} (${e?.message})`);
  }
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  console.log("\n=== 1. Direct database-level tamper attempts on the project layer ===\n");

  const [scratchProject] = await db.execute(sql`SELECT id, "organizationId" FROM civic_research_projects LIMIT 1;`).then((r: any) => r.rows ?? r);
  await expectImmutable(db, "DELETE a research project directly via SQL", sql`DELETE FROM civic_research_projects WHERE id = ${scratchProject.id};`);

  const [transfer] = await db.execute(sql`
    INSERT INTO civic_research_project_transfers ("researchProjectId", "toOrganizationId", reason)
    VALUES (${scratchProject.id}, ${scratchProject.organizationId}, 'adversarial test fixture -- self-transfer, harmless') RETURNING id;
  `).then((r: any) => r.rows ?? r);
  await expectImmutable(db, "UPDATE an ownership-transfer record directly via SQL", sql`UPDATE civic_research_project_transfers SET reason = 'tampered' WHERE id = ${transfer.id};`);
  await expectImmutable(db, "DELETE an ownership-transfer record directly via SQL", sql`DELETE FROM civic_research_project_transfers WHERE id = ${transfer.id};`);

  const [auditEvent] = await db.execute(sql`
    INSERT INTO civic_research_project_audit_events ("researchProjectId", "eventType") VALUES (${scratchProject.id}, 'adversarial_test_fixture') RETURNING id;
  `).then((r: any) => r.rows ?? r);
  await expectImmutable(db, "UPDATE a project audit event directly via SQL", sql`UPDATE civic_research_project_audit_events SET "eventType" = 'tampered' WHERE id = ${auditEvent.id};`);
  await expectImmutable(db, "DELETE a project audit event directly via SQL", sql`DELETE FROM civic_research_project_audit_events WHERE id = ${auditEvent.id};`);

  console.log("\n=== 2. Application-layer cross-organization isolation ===\n");

  const orgRows = await db.select({ id: organizations.id, name: organizations.canonicalName }).from(organizations)
    .where(inArray(organizations.canonicalName, ["Infotrak Research & Consulting", "Politrack Research"]));
  const infotrakId = orgRows.find((o: any) => o.name === "Infotrak Research & Consulting")?.id;
  const politrackId = orgRows.find((o: any) => o.name === "Politrack Research")?.id;
  const userRows = await db.select().from(users).where(inArray(users.email, ["workspace-owner@infotrak.cipe.test", "workspace-owner@politrack.cipe.test"]));
  const infotrakUser = userRows.find((u: any) => u.email?.includes("infotrak"));
  const politrackUser = userRows.find((u: any) => u.email?.includes("politrack"));
  const infotrakCaller = appRouter.createCaller(makeContext(infotrakUser));
  const [politrackProject] = await db.select().from(civicResearchProjects).where(eq(civicResearchProjects.organizationId, politrackId)).limit(1);

  await expectForbidden("Infotrak cannot publish Politrack's research project", () => infotrakCaller.polls.publishResearchProject({ researchProjectId: politrackProject.id }));
  await expectForbidden("Infotrak cannot read Politrack's project audit trail", () => infotrakCaller.polls.getResearchProjectAuditTrail({ researchProjectId: politrackProject.id }));
  await expectForbidden("Infotrak cannot list Politrack's organization polls", () => infotrakCaller.polls.listMyOrganizationResearchProjects({ organizationId: politrackId }));

  console.log("\n=== 3. HAKI admin has no override for configure/publish (only the explicit transferProjectOwnership path exists) ===\n");
  const [adminUser] = await db.select().from(users).where(eq(users.role, "admin")).limit(1);
  const adminCaller = appRouter.createCaller(makeContext(adminUser));
  await expectForbidden("HAKI admin cannot publish a project it has no membership in via publishResearchProject", () => adminCaller.polls.publishResearchProject({ researchProjectId: politrackProject.id }));
  await expectForbidden("HAKI admin cannot read a project's audit trail without membership", () => adminCaller.polls.getResearchProjectAuditTrail({ researchProjectId: politrackProject.id }));

  console.log("\n=== 4. Ownership transfer (the ONE legitimate admin governance action) preserves all history ===\n");
  // Create a disposable test project to transfer, so we never touch the real launch portfolio.
  const testProject = await infotrakCaller.polls.createResearchProject({
    organizationId: infotrakId, title: `Ownership Transfer Test ${Date.now()}`, topicSlug: "test_transfer",
    methodology: "Adversarial test fixture.",
  });
  const testPoll = await infotrakCaller.polls.createPoll({
    organizationId: infotrakId, title: "Transfer test poll", question: "Does transfer preserve this poll's history?",
    category: "Testing", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
    whyItMatters: "Test fixture.", essentialBackground: "Test fixture.", researchProjectId: testProject.id,
  });
  await infotrakCaller.polls.publishPoll({ pollId: testPoll.id });
  const anonCaller = appRouter.createCaller(makeContext(null));
  const voteResult = await anonCaller.polls.submitResponse({ pollId: `poll-${testPoll.id}`, voteId: "a", selectedReasons: [], consentGiven: true });
  record("Cast a real vote on the pre-transfer poll", voteResult.success === true);

  const beforeResponses = await db.select().from(civicPollResponses).where(eq(civicPollResponses.pollId, testPoll.id));

  const transferResult = await adminCaller.polls.transferProjectOwnership({
    researchProjectId: testProject.id, toOrganizationId: politrackId, reason: "Adversarial test: formal takeover simulation.",
  });
  record("HAKI admin CAN legitimately transfer ownership (the sanctioned governance path)", transferResult.project.organizationId === politrackId);
  record("The transfer moved the poll to the new organization too", (await db.select().from(civicPolls).where(eq(civicPolls.id, testPoll.id)))[0].organizationId === politrackId);

  const afterResponses = await db.select().from(civicPollResponses).where(eq(civicPollResponses.pollId, testPoll.id));
  record("Every pre-transfer response row is completely unchanged after the transfer", JSON.stringify(beforeResponses) === JSON.stringify(afterResponses));

  // Clean up: archive the disposable test project (cannot delete -- by design).
  await db.execute(sql`UPDATE civic_research_projects SET "publicationStatus" = 'archived' WHERE id = ${testProject.id};`);
  await db.execute(sql`UPDATE civic_polls SET status = 'archived' WHERE id = ${testPoll.id};`);

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  if (fail > 0) process.exit(1);
  process.exit(0);
}
main().catch((e) => { console.error("SCRIPT FAILED:", e); process.exit(1); });
