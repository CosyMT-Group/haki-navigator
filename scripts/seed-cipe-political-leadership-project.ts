/**
 * Political Leadership / 2027 (mandate item #10) -- retrofits the two
 * real presidential-preference and opposition-flagbearer polls built
 * earlier this session into the new Research Project structure
 * (migrations 0076-0077), and adds the mandate's third, separate
 * "leadership/priority" question. Splits topic #10 into its two natural
 * real projects (one per owning organization, matching how the
 * presidential poll is Infotrak's and the opposition poll is
 * Politrack's) rather than forcing one project to have two owners.
 *
 * Run manually: npx tsx scripts/seed-cipe-political-leadership-project.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { getDb } from "../server/db";
import { users, organizations, civicPolls, civicResearchProjects } from "../drizzle/schema";
import { eq, and, like } from "drizzle-orm";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

const TEST_DISCLOSURE = "SYSTEM TEST CASE -- this is a HAKI CIPE demonstration research project exercising the platform's immutable-voting architecture. It does not represent real commissioned public opinion research. The questions, candidate list, and methodology shown here will be recalibrated by the research organization before any real public voting begins.";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  const [infotrak] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.canonicalName, "Infotrak Research & Consulting"));
  const [politrack] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.canonicalName, "Politrack Research"));
  const [infotrakUser] = await db.select().from(users).where(like(users.email, "%infotrak.cipe.test"));
  const [politrackUser] = await db.select().from(users).where(like(users.email, "%politrack.cipe.test"));
  if (!infotrak || !politrack || !infotrakUser || !politrackUser) throw new Error("Run scripts/seed-cipe-research-organizations.ts first.");

  const infotrakCaller = appRouter.createCaller(makeContext(infotrakUser));
  const politrackCaller = appRouter.createCaller(makeContext(politrackUser));

  // ── Infotrak: Presidential Preference project ────────────────────────
  const presidentialProjectTitle = "2027 Presidential Preference & Leadership Priorities";
  let [presidentialProject] = await db.select().from(civicResearchProjects).where(and(eq(civicResearchProjects.organizationId, infotrak.id), eq(civicResearchProjects.title, presidentialProjectTitle)));
  if (!presidentialProject) {
    presidentialProject = await infotrakCaller.polls.createResearchProject({
      organizationId: infotrak.id,
      title: presidentialProjectTitle,
      topicSlug: "political-leadership-2027",
      description: "Presidential preference tracking and leadership-priority research ahead of Kenya's 2027 general election, run by Infotrak Research & Consulting.",
      sourceReference: "Real, current presidential-preference and approval tracking is a well-established category of Kenyan national polling (Infotrak, TIFA, Ipsos and others have all previously published this kind of research). Candidate list configured by Infotrak for this CIPE system test.",
      methodology: "Infotrak house methodology: telephone (CATI) and field-enumerator surveys across all 47 counties, stratified random sampling by gender and age cohort, typical national sample of 1,500-2,200 respondents, +/-2-3% margin of error at 95% confidence.",
      sampleDescription: "Registered-voter-age adults (18+), nationally representative.",
      geographicCoverage: "National (47 counties)",
      targetPopulation: "Kenyan adults 18 years and above",
      provenanceType: "haki_cipe_launch_research",
    });
    await infotrakCaller.polls.publishResearchProject({ researchProjectId: presidentialProject.id });
    console.log(`Created presidential project id=${presidentialProject.id}`);
  } else {
    console.log(`Reusing presidential project id=${presidentialProject.id}`);
  }

  // Link the EXISTING presidential poll (built earlier this session) to
  // this project via the real update procedure's underlying assignment --
  // updatePollConfiguration doesn't cover researchProjectId, so this is
  // the one direct, deliberate, non-vote-affecting metadata write this
  // script makes; it changes only which project the poll is filed under,
  // never its question/options/responses/aggregates.
  const [existingPresidentialPoll] = await db.select().from(civicPolls).where(and(eq(civicPolls.organizationId, infotrak.id), eq(civicPolls.title, "2027 Presidential Preference (CIPE System Test)"), eq(civicPolls.status, "active")));
  if (existingPresidentialPoll && !existingPresidentialPoll.researchProjectId) {
    await db.update(civicPolls).set({ researchProjectId: presidentialProject.id, updatedAt: new Date() }).where(eq(civicPolls.id, existingPresidentialPoll.id));
    console.log(`Linked existing presidential-preference poll id=${existingPresidentialPoll.id} to project id=${presidentialProject.id}`);
  }

  // New: leadership-priority question, same project.
  const priorityTitle = "Leadership Priority 2027";
  let [priorityPoll] = await db.select().from(civicPolls).where(and(eq(civicPolls.organizationId, infotrak.id), eq(civicPolls.title, priorityTitle)));
  if (!priorityPoll) {
    priorityPoll = await infotrakCaller.polls.createPoll({
      organizationId: infotrak.id,
      researchProjectId: presidentialProject.id,
      title: priorityTitle,
      question: "Which quality matters MOST to you in Kenya's next President?",
      category: "Governance & Elections",
      pollType: "single_choice",
      options: [
        { id: "corruption", label: "Fighting corruption" },
        { id: "economy", label: "Managing the economy & cost of living" },
        { id: "unity", label: "Uniting the country" },
        { id: "jobs", label: "Creating jobs" },
        { id: "services", label: "Improving healthcare & education" },
        { id: "rule_of_law", label: "Respecting the rule of law & constitution" },
      ],
      whyItMatters: TEST_DISCLOSURE,
      essentialBackground: "A separate, values-based question from the candidate-preference poll -- asking what quality Kenyans want most in a leader, independent of who that leader is. Run by Infotrak Research & Consulting's own CIPE workspace.",
      jurisdiction: "national",
      resultsVisibility: "public",
      isDemo: true,
    });
    await infotrakCaller.polls.publishPoll({ pollId: priorityPoll.id });
    console.log(`Created and published leadership-priority poll id=${priorityPoll.id}`);
  } else {
    console.log(`Reusing leadership-priority poll id=${priorityPoll.id}`);
  }

  // ── Politrack: Opposition/Coalition Flagbearer project ────────────────
  const oppositionProjectTitle = "2027 Opposition & Coalition Flagbearer Preference";
  let [oppositionProject] = await db.select().from(civicResearchProjects).where(and(eq(civicResearchProjects.organizationId, politrack.id), eq(civicResearchProjects.title, oppositionProjectTitle)));
  if (!oppositionProject) {
    oppositionProject = await politrackCaller.polls.createResearchProject({
      organizationId: politrack.id,
      title: oppositionProjectTitle,
      topicSlug: "political-leadership-2027",
      description: "Opposition/coalition flagbearer preference tracking ahead of Kenya's 2027 general election, run by Politrack Research. A separate, independently configurable research question from Infotrak's presidential-preference project above.",
      sourceReference: "Opposition-coalition dynamics tracking is a well-established category of Kenyan political polling. Candidate list configured by Politrack for this CIPE system test; not hard-coded into the application.",
      methodology: "Politrack house methodology: telephone and field surveys targeting registered-voter-age respondents, stratified by county and constituency, typical national sample of 1,200-1,800 respondents, +/-2-3% margin of error at 95% confidence.",
      sampleDescription: "Registered-voter-age adults (18+), nationally representative.",
      geographicCoverage: "National (47 counties)",
      targetPopulation: "Kenyan adults 18 years and above",
      provenanceType: "haki_cipe_launch_research",
    });
    await politrackCaller.polls.publishResearchProject({ researchProjectId: oppositionProject.id });
    console.log(`Created opposition project id=${oppositionProject.id}`);
  } else {
    console.log(`Reusing opposition project id=${oppositionProject.id}`);
  }

  const [existingOppositionPoll] = await db.select().from(civicPolls).where(and(eq(civicPolls.organizationId, politrack.id), eq(civicPolls.title, "2027 Opposition & Coalition Flagbearer Preference (CIPE System Test)"), eq(civicPolls.status, "active")));
  if (existingOppositionPoll && !existingOppositionPoll.researchProjectId) {
    await db.update(civicPolls).set({ researchProjectId: oppositionProject.id, updatedAt: new Date() }).where(eq(civicPolls.id, existingOppositionPoll.id));
    console.log(`Linked existing opposition poll id=${existingOppositionPoll.id} to project id=${oppositionProject.id}`);
  }

  // Cast seed votes + publish aggregate for the new leadership-priority poll only
  // (the presidential/opposition polls already have real votes + aggregates from earlier this session).
  const [freshPriority] = await db.select().from(civicPolls).where(eq(civicPolls.id, priorityPoll.id));
  if ((freshPriority.totalResponses ?? 0) === 0) {
    const counties = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Kiambu", "Machakos", "Kajiado", "Kilifi", "Nyeri"];
    const weights = [5, 4, 2, 4, 3, 2]; // corruption, economy, unity, jobs, services, rule_of_law
    const optionIds = ["corruption", "economy", "unity", "jobs", "services", "rule_of_law"];
    let i = 0;
    for (let idx = 0; idx < optionIds.length; idx++) {
      const count = Math.max(1, Math.round((weights[idx] / weights.reduce((a, b) => a + b, 0)) * 20));
      for (let n = 0; n < count; n++) {
        await infotrakCaller.polls.submitResponse({
          pollId: `poll-${priorityPoll.id}`, voteId: optionIds[idx], selectedReasons: [], consentGiven: true,
          county: counties[i % counties.length], sessionToken: `cipe-launch-seed-priority-${i}`,
          submissionChannel: i % 5 === 0 ? "ussd" : "web",
          isSeedData: true,
        } as any);
        i++;
      }
    }
    await infotrakCaller.polls.publishAggregate({ pollId: priorityPoll.id, includeSeedData: true } as any);
    console.log(`Cast ${i} seed votes for leadership-priority poll and published aggregate.`);
  }

  console.log("\nDone.");
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
