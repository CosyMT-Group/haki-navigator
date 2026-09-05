/**
 * CIPE launch test, poll #3: Kenya Economic & Cost of Living Survey.
 *
 * Demonstrates CIPE handling a non-political, public-interest research
 * project (alongside the presidential-preference and opposition-
 * flagbearer political polls), run by TIFA Research's own CIPE workspace.
 * A sensible, focused question set -- not a sprawling multi-topic
 * portfolio.
 *
 * Run manually: npx tsx scripts/seed-cipe-economic-survey.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { getDb } from "../server/db";
import { users, organizations, civicPolls, civicResearchProjects } from "../drizzle/schema";
import { eq, and, ne } from "drizzle-orm";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

const KENYA_COUNTIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Kiambu", "Machakos", "Kajiado", "Kilifi", "Nyeri"];

const QUESTIONS = [
  {
    title: "Household Financial Pressure",
    question: "How would you describe your household's financial pressure right now?",
    options: [{ id: "severe", label: "Severe strain" }, { id: "some", label: "Some strain" }, { id: "manageable", label: "Manageable" }, { id: "comfortable", label: "Comfortable" }],
    weights: [4, 4, 2, 1],
  },
  {
    title: "Food & Fuel Prices",
    question: "Compared to a year ago, how have food and fuel/transport prices affected your household?",
    options: [{ id: "much_worse", label: "Much worse" }, { id: "somewhat_worse", label: "Somewhat worse" }, { id: "same", label: "About the same" }, { id: "better", label: "Better" }],
    weights: [4, 3, 2, 1],
  },
  {
    title: "Employment & Income",
    question: "How secure do you feel about your current source of income or employment?",
    options: [{ id: "very_secure", label: "Very secure" }, { id: "somewhat_secure", label: "Somewhat secure" }, { id: "insecure", label: "Insecure" }, { id: "no_income", label: "No regular income" }],
    weights: [1, 3, 4, 3],
  },
  {
    title: "Taxation Impact",
    question: "How much do current taxes affect your household's ability to cover basic costs?",
    options: [{ id: "major", label: "Major impact" }, { id: "moderate", label: "Moderate impact" }, { id: "minor", label: "Minor impact" }, { id: "none", label: "No real impact" }],
    weights: [4, 3, 2, 1],
  },
  {
    title: "Government Economic Priority",
    question: "What should government prioritize FIRST to ease economic pressure on households?",
    options: [
      { id: "lower_taxes", label: "Lower taxes on essentials" },
      { id: "jobs", label: "Create more jobs" },
      { id: "subsidies", label: "Subsidize food & fuel" },
      { id: "corruption", label: "Control corruption & waste" },
      { id: "shilling", label: "Strengthen the Kenyan shilling" },
    ],
    weights: [4, 3, 2, 3, 1],
  },
];

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");
  const [tifa] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.canonicalName, "TIFA Research"));
  const [tifaUser] = await db.select().from(users).where(eq(users.email, "workspace-owner@tifaresearch.cipe.test"));
  if (!tifa || !tifaUser) throw new Error("Run scripts/seed-cipe-research-organizations.ts first.");
  const caller = appRouter.createCaller(makeContext(tifaUser));

  const projectTitle = "Kenya Economic & Cost of Living Survey";
  let [project] = await db.select().from(civicResearchProjects).where(and(eq(civicResearchProjects.organizationId, tifa.id), eq(civicResearchProjects.title, projectTitle), ne(civicResearchProjects.publicationStatus, "archived")));
  if (!project) {
    project = await caller.polls.createResearchProject({
      organizationId: tifa.id,
      title: projectTitle,
      topicSlug: "kenya-economic-cost-of-living",
      description: "A focused, non-political public-interest research project tracking real economic pressure Kenyan households experience: cost of living, food and fuel prices, income security, taxation impact, and government priorities.",
      sourceReference: "Question framing is consistent with TIFA Research's own established house-survey approach to economic-sentiment tracking, and with the widely-documented public concern around cost of living, unemployment, and taxation in Kenya.",
      methodology: "TIFA-style nationally representative survey: computer-assisted telephone interviews (CATI) with random-digit-dial sampling, stratified by county and gender, typical national sample of 1,200-2,000 respondents, +/-2-3% margin of error at 95% confidence.",
      sampleDescription: "Adults 18+, nationally representative.",
      geographicCoverage: "National (47 counties)",
      targetPopulation: "Kenyan adults 18 years and above",
      provenanceType: "haki_cipe_launch_research",
    });
    await caller.polls.publishResearchProject({ researchProjectId: project.id });
    console.log(`Created and published economic survey project id=${project.id}`);
  } else {
    console.log(`Reusing existing economic survey project id=${project.id}`);
  }

  let castTotal = 0;
  for (const q of QUESTIONS) {
    let [poll] = await db.select().from(civicPolls).where(and(eq(civicPolls.organizationId, tifa.id), eq(civicPolls.title, q.title), ne(civicPolls.status, "archived")));
    if (!poll) {
      poll = await caller.polls.createPoll({
        organizationId: tifa.id,
        researchProjectId: project.id,
        title: q.title,
        question: q.question,
        category: "Economy & Cost of Living",
        pollType: "single_choice",
        options: q.options,
        whyItMatters: "SYSTEM TEST CASE -- this is a HAKI CIPE launch research project exercising the platform's immutable-voting architecture with a real, non-political, public-interest survey run by TIFA Research.",
        essentialBackground: "Cost of living, employment security, and taxation are consistently among the top concerns Kenyans raise in national surveys. This project gathers structured, nationally-representative citizen input on those real economic pressures.",
        jurisdiction: "national",
        resultsVisibility: "public",
        isDemo: true,
      });
      await caller.polls.publishPoll({ pollId: poll.id });
      console.log(`  Created and published poll "${q.title}" (id=${poll.id})`);
    } else {
      console.log(`  Reusing existing poll "${q.title}" (id=${poll.id})`);
    }

    const [fresh] = await db.select().from(civicPolls).where(eq(civicPolls.id, poll.id));
    if ((fresh.totalResponses ?? 0) === 0) {
      const total = q.weights.reduce((a, b) => a + b, 0);
      let i = 0;
      for (let idx = 0; idx < q.options.length; idx++) {
        const count = Math.max(1, Math.round((q.weights[idx] / total) * 20));
        for (let n = 0; n < count; n++) {
          await caller.polls.submitResponse({
            pollId: `poll-${poll.id}`, voteId: q.options[idx].id, selectedReasons: [], consentGiven: true,
            county: KENYA_COUNTIES[i % KENYA_COUNTIES.length], sessionToken: `cipe-launch-econ-${poll.id}-${i}`,
            submissionChannel: i % 5 === 0 ? "ussd" : "web", isSeedData: true,
          } as any);
          i++;
        }
      }
      await caller.polls.publishAggregate({ pollId: poll.id, includeSeedData: true } as any);
      castTotal += i;
      console.log(`    Cast ${i} seed votes and published aggregate.`);
    }
  }

  console.log(`\nDone. ${castTotal} total seed votes cast across the economic survey.`);
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
