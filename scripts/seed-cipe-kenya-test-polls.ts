/**
 * CIPE Immutable Voting mandate -- full end-to-end exercise using the REAL
 * tRPC procedures (appRouter.createCaller), not direct table writes, so
 * this script is itself proof that CREATE -> CONFIGURE -> PUBLISH -> VOTE
 * -> IMMUTABLE SUBMISSION -> AGGREGATE -> AUDIT -> DISPLAY RESULTS works
 * end-to-end through the same code path the frontend uses.
 *
 * Builds the two named Kenya test cases (requirements #4 and #5) under two
 * of the four real research organizations seeded by
 * scripts/seed-cipe-research-organizations.ts, then runs the adversarial
 * checks named in requirement #6 through the APPLICATION layer (the
 * database-level adversarial checks live separately in
 * scripts/test-cipe-immutability-adversarial.ts) -- cross-organization
 * tampering and HAKI-admin tampering must both be rejected, and legitimate
 * actions must still work afterward.
 *
 * Idempotent-ish: uses fixed slugs, but each run casts a fresh batch of
 * votes (real, permanent, additive -- by design). Safe to re-run; it will
 * simply add more real votes to the same two test-case research projects
 * rather than erroring or duplicating the polls themselves.
 *
 * Run manually: npx tsx scripts/seed-cipe-kenya-test-polls.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { getDb } from "../server/db";
import { users, organizations, civicPolls } from "../drizzle/schema";
import { eq, inArray, and } from "drizzle-orm";

let pass = 0;
let fail = 0;
function record(label: string, ok: boolean, detail?: string) {
  if (ok) { pass++; console.log(`  PASS  ${label}`); }
  else { fail++; console.log(`  FAIL  ${label}${detail ? " -- " + detail : ""}`); }
}
async function expectForbidden(label: string, fn: () => Promise<any>) {
  try {
    await fn();
    record(label, false, "operation SUCCEEDED -- it should have been rejected as FORBIDDEN");
  } catch (e: any) {
    const code = e?.code ?? e?.data?.code;
    record(label, code === "FORBIDDEN", code === "FORBIDDEN" ? undefined : `rejected, but with code=${code}, not FORBIDDEN (${e?.message})`);
  }
}

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

const KENYA_COUNTIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Kiambu", "Machakos", "Kilifi", "Meru", "Kakamega"];

async function castRealisticVotes(caller: any, pollIdStr: string, votesByOption: Record<string, number>) {
  let i = 0;
  for (const [voteId, count] of Object.entries(votesByOption)) {
    for (let n = 0; n < count; n++) {
      await caller.polls.submitResponse({
        pollId: pollIdStr,
        voteId,
        selectedReasons: [],
        county: KENYA_COUNTIES[i % KENYA_COUNTIES.length],
        consentGiven: true,
        sessionToken: `cipe-test-session-${pollIdStr}-${i}`,
      });
      i++;
    }
  }
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  const orgRows = await db.select({ id: organizations.id, name: organizations.canonicalName }).from(organizations)
    .where(inArray(organizations.canonicalName, ["TIFA Research", "Ipsos Kenya", "Infotrak Research & Consulting", "Politrack Research"]));
  const orgByName = Object.fromEntries(orgRows.map((o: any) => [o.name, o.id]));
  const missing = ["TIFA Research", "Ipsos Kenya", "Infotrak Research & Consulting", "Politrack Research"].filter(n => !orgByName[n]);
  if (missing.length) throw new Error(`Run scripts/seed-cipe-research-organizations.ts first -- missing: ${missing.join(", ")}`);

  const userRows = await db.select().from(users).where(inArray(users.email, [
    "workspace-owner@tifaresearch.cipe.test", "workspace-owner@ipsos.cipe.test",
    "workspace-owner@infotrak.cipe.test", "workspace-owner@politrack.cipe.test",
  ]));
  const userByOrg: Record<string, any> = {};
  for (const u of userRows) {
    if (u.email?.includes("tifaresearch")) userByOrg["TIFA Research"] = u;
    if (u.email?.includes("ipsos")) userByOrg["Ipsos Kenya"] = u;
    if (u.email?.includes("infotrak")) userByOrg["Infotrak Research & Consulting"] = u;
    if (u.email?.includes("politrack")) userByOrg["Politrack Research"] = u;
  }
  const [adminUser] = await db.select().from(users).where(eq(users.role, "admin")).limit(1);
  const [randomCitizen] = await db.select().from(users).where(eq(users.role, "user")).limit(1);
  if (!adminUser) throw new Error("No admin user found -- expected agrihq.africa@gmail.com to already have role=admin.");

  const infotrakCaller = appRouter.createCaller(makeContext(userByOrg["Infotrak Research & Consulting"]));
  const politrackCaller = appRouter.createCaller(makeContext(userByOrg["Politrack Research"]));
  const tifaCaller = appRouter.createCaller(makeContext(userByOrg["TIFA Research"]));
  const ipsosCaller = appRouter.createCaller(makeContext(userByOrg["Ipsos Kenya"]));
  const adminCaller = appRouter.createCaller(makeContext(adminUser));
  const anonCaller = appRouter.createCaller(makeContext(null));
  const citizenCaller = randomCitizen ? appRouter.createCaller(makeContext(randomCitizen)) : null;

  const TEST_DISCLOSURE = "SYSTEM TEST CASE -- this is a HAKI CIPE demonstration research project exercising the platform's immutable-voting architecture. It does not represent real commissioned public opinion research. The questions, candidate list, and methodology shown here will be recalibrated by the research organization before any real public voting begins.";

  const PRESIDENTIAL_TITLE = "2027 Presidential Preference (CIPE System Test)";
  const OPPOSITION_TITLE = "2027 Opposition & Coalition Flagbearer Preference (CIPE System Test)";

  console.log("\n=== 1. CREATE (requirement #4: presidential preference test case, owned by Infotrak) ===\n");
  // Idempotency check matches on (organizationId, title), not slug --
  // createPoll always appends a random suffix to the slug, so a fixed-slug
  // equality check here would never match and would silently create a
  // fresh duplicate research project on every re-run (a real bug an
  // earlier version of this script had; the two duplicate projects it
  // created were archived, not deleted, per the same immutability rule
  // this script exists to test -- see civic_poll_audit_events for polls
  // id 6-9).
  let [existingPresidential] = await db.select().from(civicPolls)
    .where(and(eq(civicPolls.organizationId, orgByName["Infotrak Research & Consulting"]), eq(civicPolls.title, PRESIDENTIAL_TITLE)));
  let presidentialPoll: any;
  if (existingPresidential) {
    presidentialPoll = existingPresidential;
    console.log(`  Reusing existing presidential test poll id=${presidentialPoll.id}`);
  } else {
    presidentialPoll = await infotrakCaller.polls.createPoll({
      organizationId: orgByName["Infotrak Research & Consulting"],
      title: PRESIDENTIAL_TITLE,
      question: "If a presidential election were held today, who would you prefer as President?",
      category: "Governance & Elections",
      pollType: "single_choice",
      options: [
        { id: "ruto", label: "William Ruto" },
        { id: "sifuna", label: "Edwin Sifuna" },
        { id: "wamalwa", label: "Eugene Wamalwa" },
        { id: "gachagua", label: "Rigathi Gachagua" },
        { id: "matiangi", label: "Fred Matiang'i" },
        { id: "kalonzo", label: "Kalonzo Musyoka" },
      ],
      whyItMatters: TEST_DISCLOSURE,
      essentialBackground: "Kenya holds general elections every five years under Article 136 of the Constitution. This CIPE system-test research project exercises the full create-configure-publish-vote-aggregate-audit pipeline using a realistic presidential-preference scenario, run by Infotrak Research & Consulting's own CIPE workspace.",
      jurisdiction: "national",
      resultsVisibility: "public",
      isDemo: true,
    });
    record("createPoll (Infotrak, presidential test case)", presidentialPoll.status === "draft" && presidentialPoll.organizationId === orgByName["Infotrak Research & Consulting"]);
  }

  console.log("\n=== 2. CREATE (requirement #5: opposition/flagbearer test case, owned by Politrack) ===\n");
  let [existingOpposition] = await db.select().from(civicPolls)
    .where(and(eq(civicPolls.organizationId, orgByName["Politrack Research"]), eq(civicPolls.title, OPPOSITION_TITLE)));
  let oppositionPoll: any;
  if (existingOpposition) {
    oppositionPoll = existingOpposition;
    console.log(`  Reusing existing opposition test poll id=${oppositionPoll.id}`);
  } else {
    oppositionPoll = await politrackCaller.polls.createPoll({
      organizationId: orgByName["Politrack Research"],
      title: OPPOSITION_TITLE,
      question: "If the opposition/coalition selected a single flagbearer today, who would you prefer?",
      category: "Governance & Elections",
      pollType: "single_choice",
      options: [
        { id: "wamalwa", label: "Eugene Wamalwa" },
        { id: "gachagua", label: "Rigathi Gachagua" },
        { id: "matiangi", label: "Fred Matiang'i" },
        { id: "kalonzo", label: "Kalonzo Musyoka" },
        { id: "sifuna", label: "Edwin Sifuna" },
      ],
      whyItMatters: TEST_DISCLOSURE,
      essentialBackground: "A separate, independently configurable research question from the presidential-preference test case above -- demonstrating that a research organization can define and later recalibrate its own candidate list and methodology before any real public voting begins. Run by Politrack Research's own CIPE workspace.",
      jurisdiction: "national",
      resultsVisibility: "public",
      isDemo: true,
    });
    record("createPoll (Politrack, opposition/flagbearer test case)", oppositionPoll.status === "draft" && oppositionPoll.organizationId === orgByName["Politrack Research"]);
  }

  console.log("\n=== 3. CREATE (requirement #7: TIFA and Ipsos each get their own real test project) ===\n");
  for (const [caller, orgName] of [
    [tifaCaller, "TIFA Research"],
    [ipsosCaller, "Ipsos Kenya"],
  ] as const) {
    const title = `${orgName} CIPE Workspace Test Project`;
    const [existing] = await db.select().from(civicPolls).where(and(eq(civicPolls.organizationId, orgByName[orgName]), eq(civicPolls.title, title)));
    if (existing) { console.log(`  Reusing existing ${orgName} test poll id=${existing.id}`); continue; }
    const created = await caller.polls.createPoll({
      organizationId: orgByName[orgName],
      title,
      question: "Overall, how satisfied are you with your county government's service delivery?",
      category: "Governance & Public Services",
      pollType: "scale_5",
      options: [
        { id: "very_satisfied", label: "Very Satisfied" },
        { id: "satisfied", label: "Satisfied" },
        { id: "neutral", label: "Neutral" },
        { id: "dissatisfied", label: "Dissatisfied" },
        { id: "very_dissatisfied", label: "Very Dissatisfied" },
      ],
      whyItMatters: TEST_DISCLOSURE,
      essentialBackground: `Minimal real research project demonstrating that ${orgName} has its own genuine, independent CIPE workspace, separate from every other organization's.`,
      jurisdiction: "national",
      resultsVisibility: "public",
      isDemo: true,
    });
    record(`createPoll (${orgName}, minimal workspace-proof test project)`, created.status === "draft");
  }

  console.log("\n=== 4. CONFIGURE / recalibrate (requirement #5: prove the org can adjust before publishing) ===\n");
  const configured = await infotrakCaller.polls.updatePollConfiguration({
    pollId: presidentialPoll.id,
    reason: "Recalibration pass before publishing: clarified essential background wording.",
    essentialBackground: presidentialPoll.essentialBackground + " (Recalibrated once before publishing, as a real correction event -- see the audit trail.)",
  });
  record("updatePollConfiguration (Infotrak recalibrates its own draft poll)", configured.essentialBackground.includes("Recalibrated once"));

  console.log("\n=== 5. PUBLISH ===\n");
  for (const [caller, poll, orgName] of [
    [infotrakCaller, presidentialPoll, "Infotrak"],
    [politrackCaller, oppositionPoll, "Politrack"],
  ] as const) {
    const [fresh] = await db.select().from(civicPolls).where(eq(civicPolls.id, poll.id));
    if (fresh.status === "draft") {
      const published = await caller.polls.publishPoll({ pollId: poll.id });
      record(`publishPoll (${orgName})`, published.status === "active" && !!published.publishedAt);
    } else {
      console.log(`  ${orgName}'s poll already published (status=${fresh.status}), skipping.`);
    }
  }

  console.log("\n=== 6. VOTE (real, permanent, immutable submissions) ===\n");
  await castRealisticVotes(anonCaller, `poll-${presidentialPoll.id}`, {
    ruto: 4, sifuna: 2, wamalwa: 3, gachagua: 2, matiangi: 1, kalonzo: 2, undecided: 1,
  });
  await castRealisticVotes(anonCaller, `poll-${oppositionPoll.id}`, {
    wamalwa: 3, gachagua: 2, matiangi: 2, kalonzo: 3, sifuna: 1,
  });
  console.log("  Cast realistic vote batches on both test-case polls.");

  console.log("\n=== 7. AGGREGATE (append-only, computed from real responses) ===\n");
  const presidentialAgg = await infotrakCaller.polls.publishAggregate({ pollId: presidentialPoll.id });
  record("publishAggregate (Infotrak)", presidentialAgg.totalResponses > 0 && Array.isArray(presidentialAgg.distributionJson));
  const oppositionAgg = await politrackCaller.polls.publishAggregate({ pollId: oppositionPoll.id });
  record("publishAggregate (Politrack)", oppositionAgg.totalResponses > 0 && Array.isArray(oppositionAgg.distributionJson));

  console.log("\n=== 8. DISPLAY RESULTS (public, anonymous caller -- same as any citizen visiting /polls) ===\n");
  const presidentialResults = await anonCaller.polls.getPollAnalytics({ pollId: `poll-${presidentialPoll.id}` });
  record("getPollAnalytics returns real published results to an anonymous citizen", presidentialResults.totalResponses > 0 && presidentialResults.dataStatus === "illustrative");
  console.log("  Presidential preference distribution:", JSON.stringify(presidentialResults.distribution));

  console.log("\n=== 9. AUDIT / PROVENANCE ===\n");
  const audit = await infotrakCaller.polls.getPollAuditTrail({ pollId: presidentialPoll.id });
  record("getPollAuditTrail returns created/configured/published/aggregate_published events", ["created", "configured", "published", "aggregate_published"].every(t => audit.auditEvents.some((e: any) => e.eventType === t)));
  record("getPollAuditTrail returns the recalibration correction record", audit.corrections.some((c: any) => c.fieldName === "essentialBackground"));

  console.log("\n=== 10. ADVERSARIAL: cross-organization isolation (requirement #7) ===\n");
  await expectForbidden("Infotrak cannot updatePollConfiguration on Politrack's poll", () =>
    infotrakCaller.polls.updatePollConfiguration({ pollId: oppositionPoll.id, reason: "hostile takeover attempt", title: "HIJACKED" }));
  await expectForbidden("Infotrak cannot publishPoll for Politrack's poll", () =>
    infotrakCaller.polls.publishPoll({ pollId: oppositionPoll.id }));
  await expectForbidden("Infotrak cannot closePoll for Politrack's poll", () =>
    infotrakCaller.polls.closePoll({ pollId: oppositionPoll.id }));
  await expectForbidden("Infotrak cannot publishAggregate for Politrack's poll", () =>
    infotrakCaller.polls.publishAggregate({ pollId: oppositionPoll.id }));
  await expectForbidden("Infotrak cannot read Politrack's audit trail", () =>
    infotrakCaller.polls.getPollAuditTrail({ pollId: oppositionPoll.id }));
  await expectForbidden("Infotrak cannot create a poll under Politrack's organizationId", () =>
    infotrakCaller.polls.createPoll({ organizationId: orgByName["Politrack Research"], title: "Hostile poll attempt", question: "Is this a legitimate question?", category: "Test Category", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }], whyItMatters: "Placeholder text long enough to pass validation.", essentialBackground: "Placeholder text long enough to pass validation." }));

  console.log("\n=== 11. ADVERSARIAL: HAKI administrator has no override (core mandate requirement) ===\n");
  await expectForbidden("HAKI admin cannot updatePollConfiguration on Infotrak's poll", () =>
    adminCaller.polls.updatePollConfiguration({ pollId: presidentialPoll.id, reason: "admin override attempt", title: "ADMIN HIJACKED" }));
  await expectForbidden("HAKI admin cannot publishPoll/closePoll on any org's poll", () =>
    adminCaller.polls.closePoll({ pollId: presidentialPoll.id }));
  await expectForbidden("HAKI admin cannot publishAggregate on any org's poll", () =>
    adminCaller.polls.publishAggregate({ pollId: presidentialPoll.id }));
  await expectForbidden("HAKI admin cannot create a poll under an org it does not belong to", () =>
    adminCaller.polls.createPoll({ organizationId: orgByName["Infotrak Research & Consulting"], title: "Admin poll attempt", question: "Is this a legitimate question?", category: "Test Category", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }], whyItMatters: "Placeholder text long enough to pass validation.", essentialBackground: "Placeholder text long enough to pass validation." }));

  console.log("\n=== 12. ADVERSARIAL: an unrelated citizen has no workspace access ===\n");
  if (citizenCaller) {
    await expectForbidden("A random citizen (no membership anywhere) cannot create a poll under Infotrak", () =>
      citizenCaller.polls.createPoll({ organizationId: orgByName["Infotrak Research & Consulting"], title: "Citizen poll attempt", question: "Is this a legitimate question?", category: "Test Category", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }], whyItMatters: "Placeholder text long enough to pass validation.", essentialBackground: "Placeholder text long enough to pass validation." }));
  } else {
    console.log("  (skipped -- no ordinary 'user'-role account exists in this database to use for this check)");
  }

  console.log("\n=== 13. No procedure exists at all to mutate or delete a submitted response ===\n");
  const pollsProcedureNames = Object.keys((appRouter as any)._def.procedures).filter(k => k.startsWith("polls."));
  const hasForbiddenProcedure = pollsProcedureNames.some(k => /delete.*response|update.*response|remove.*response/i.test(k));
  record("No polls.* procedure named anything like update/delete/removeResponse exists", !hasForbiddenProcedure, hasForbiddenProcedure ? pollsProcedureNames.join(", ") : undefined);

  console.log("\n=== 14. Legitimate actions still work after every adversarial attempt above ===\n");
  const reconfirm = await infotrakCaller.polls.updatePollConfiguration({
    pollId: presidentialPoll.id, reason: "Post-adversarial-test sanity check.", category: "Governance & Elections",
  });
  record("Infotrak can still legitimately configure its own poll after the attack attempts", reconfirm.id === presidentialPoll.id);
  const stillPublic = await anonCaller.polls.getPollAnalytics({ pollId: `poll-${presidentialPoll.id}` });
  record("Public results are unaffected by every rejected tampering attempt", stillPublic.totalResponses === presidentialResults.totalResponses);

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  if (fail > 0) process.exit(1);
  process.exit(0);
}
main().catch((e) => { console.error("SCRIPT FAILED:", e); process.exit(1); });
