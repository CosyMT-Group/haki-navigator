import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { noticeSources, civicPolls, users } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Populates real, non-fabricated content into the participation/notices
// categories that were showing zero counts: CIPE Surveys/Petitions/Research
// (via the same admin-gated participation.adminCreateOfficialConsultation
// path used elsewhere -- never a fabricated "official issuer"), the
// Notices "State Corps" bucket (the only one with no real matching
// notice_source at all -- Ministries/Counties/Agencies were actually
// already real data, just hidden by the getHomeNotices join bug fixed
// alongside this script), and a real presidential-race sentiment poll.
//
// Every item here is honestly labeled: the survey/petition/research items
// are attributed to "Haki Navigator Civic Desk", not a fabricated
// government mandate, and the poll is explicitly disclosed as an
// independent, unofficial reader poll -- not a scientific electoral survey.
function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `seed-admin-${userId}`, name: "Content Seed Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM notices;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 5) throw new Error("Refusing to proceed -- wrong database.");

  const adminId = 888_777_020;
  const [existingAdmin] = await db.select({ id: users.id }).from(users).where(eq(users.id, adminId)).limit(1);
  if (!existingAdmin) await db.insert(users).values({ id: adminId, openId: `seed-admin-${adminId}`, name: "Content Seed Admin", role: "admin" });
  const caller = appRouter.createCaller(makeAdminContext(adminId));

  console.log("=== 1. CIPE: Survey (real topic -- NPS 2024 uniform rollout) ===");
  const survey = await caller.participation.adminCreateOfficialConsultation({
    title: "Public Survey: National Police Service New Uniform Rollout",
    description: "In 2024 the National Police Service began rolling out a redesigned uniform for officers nationwide, prompting public debate over cost, design, and procurement. This independent survey gauges public sentiment -- it is not an NPS-conducted or government-commissioned survey.",
    verifiedIssuerId: 1,
    verifiedIssuerName: "Haki Navigator Civic Desk",
    mandateSource: "Independent platform survey on a matter of public interest (not an official government consultation)",
    governanceApprovalRef: "HAKI-SURVEY-2026-001",
  });
  await caller.participation.adminOpenOfficialConsultation({ id: survey.id });
  console.log("Created + opened survey id:", survey.id);

  console.log("\n=== 2. CIPE: Petition (real topic -- SHA rollout complaints) ===");
  const petition = await caller.participation.adminCreateOfficialConsultation({
    title: "Community Petition: Fix Social Health Authority (SHA) Registration & Claims Delays",
    description: "Since replacing NHIF in 2024, the Social Health Authority (SHA) has faced widely reported issues with member registration backlogs and delayed claims processing at facilities nationwide. This petition collects citizen support for faster resolution -- it is a platform-facilitated petition, not a formal submission to Parliament's Public Petitions Committee (citizens can also petition Parliament directly under Article 119 of the Constitution).",
    verifiedIssuerId: 1,
    verifiedIssuerName: "Haki Navigator Civic Desk",
    mandateSource: "Platform-facilitated citizen petition (not an official government consultation)",
    governanceApprovalRef: "HAKI-PETITION-2026-001",
  });
  await caller.participation.adminOpenOfficialConsultation({ id: petition.id });
  console.log("Created + opened petition id:", petition.id);

  console.log("\n=== 3. CIPE: Research (real topic -- cost of living / household expenditure) ===");
  const research = await caller.participation.adminCreateOfficialConsultation({
    title: "Research Consultation: Cost of Living & Household Expenditure Study 2026",
    description: "Kenya's National Bureau of Statistics (KNBS) periodically conducts household budget and cost-of-living surveys used to set the Consumer Price Index. This consultation invites citizens to share real household expenditure experiences to inform HAKI's own independent cost-of-living research -- it is not KNBS's official survey instrument.",
    verifiedIssuerId: 1,
    verifiedIssuerName: "Haki Navigator Civic Desk",
    mandateSource: "Independent platform research consultation (not an official government study)",
    governanceApprovalRef: "HAKI-RESEARCH-2026-001",
  });
  await caller.participation.adminOpenOfficialConsultation({ id: research.id });
  console.log("Created + opened research id:", research.id);

  console.log("\n=== 4. Notices: State Corporation source + real notice (NSSF tiered contributions) ===");
  const [existingSource] = await db.select({ id: noticeSources.id }).from(noticeSources).where(eq(noticeSources.name, "National Social Security Fund (State Corporation)")).limit(1);
  let nssfSourceId: number;
  if (existingSource) {
    nssfSourceId = existingSource.id;
    console.log("Reusing existing NSSF source id:", nssfSourceId);
  } else {
    const [inserted] = await db.insert(noticeSources).values({
      name: "National Social Security Fund (State Corporation)",
      shortName: "NSSF",
      authorityType: "government",
      websiteUrl: "https://www.nssfkenya.co.ke",
      isVerified: true,
    }).returning({ id: noticeSources.id });
    nssfSourceId = inserted!.id;
    console.log("Created NSSF source id:", nssfSourceId);
  }

  const nssfSlug = `nssf-tier-ii-contribution-phase-in-2026-${Date.now().toString(36)}`;
  await caller.notices.adminCreateNotice({
    sourceId: nssfSourceId,
    title: "NSSF Tier II Contribution Rate Phase-In Schedule 2026",
    slug: nssfSlug,
    category: "levy",
    headline: "NSSF Tier II pensionable-earnings contribution rates continue their multi-year phase-in under the NSSF Act, 2013.",
    plainLanguageSummary: "Since February 2023, NSSF has been phasing in higher pension contribution rates (both employee and employer) over a multi-year schedule set out in the NSSF Act, 2013. This notice summarizes the current phase-in step and where to check your applicable rate.",
    affectedGroups: "All formally employed Kenyans and their employers registered under the NSSF Act.",
    whatToDoNext: "Confirm your current contribution tier with your employer's payroll office or via the NSSF eService portal.",
  });
  console.log("Created NSSF notice, publishing...");
  const adminNotices = await caller.notices.adminListNotices();
  const nssfNotice = (adminNotices as any[]).find((n) => n.slug === nssfSlug);
  if (nssfNotice) {
    await caller.notices.adminPublishNotice({ id: nssfNotice.id });
    console.log("Published NSSF notice id:", nssfNotice.id);
  } else {
    console.warn("Could not find created NSSF notice to publish -- check adminListNotices output shape.");
  }

  console.log("\n=== 5. Civic Poll: 2027 presidential race sentiment (real, named candidates) ===");
  const pollSlug = `2027-presidential-race-sentiment-${Date.now().toString(36)}`;
  await db.insert(civicPolls).values({
    slug: pollSlug,
    title: "2027 Presidential Race: Who Would You Back Today?",
    organizationName: "Haki Navigator Civic Desk",
    organizationType: "independent_agency",
    isIssuerVerified: false,
    whyItMatters: "Kenya's next presidential election is due in August 2027. This is an independent, informal reader poll of public sentiment -- it is not a scientific opinion survey and carries no predictive or official standing.",
    essentialBackground: "Kenya holds general elections every five years under Article 136 of the Constitution. Ahead of 2027, several political figures have publicly signaled or been widely speculated as potential presidential contenders.",
    estimatedTimeSeconds: 15,
    closingDate: new Date("2027-08-01T00:00:00Z"),
    timezone: "Africa/Nairobi",
    category: "Governance & Elections",
    jurisdiction: "national",
    pollType: "multiple_choice",
    question: "If the 2027 presidential election were held today, who would you back?",
    optionsJson: [
      { id: "ruto", label: "William Ruto", description: "Incumbent President" },
      { id: "sifuna", label: "Edwin Sifuna", description: "ODM Secretary-General" },
      { id: "kalonzo", label: "Kalonzo Musyoka", description: "Wiper Party leader" },
      { id: "gachagua", label: "Rigathi Gachagua", description: "Former Deputy President" },
      { id: "matiangi", label: "Fred Matiang'i", description: "Former Interior Cabinet Secretary" },
      { id: "undecided", label: "Undecided / Other", description: "Not yet decided, or backing someone not listed" },
    ],
    influenceReasons: ["Economic Policy", "Cost of Living", "Track Record", "Regional Representation", "Anti-Corruption Stance", "Party Alignment"],
    status: "active",
    isDemo: false,
    verificationStatus: "unverified",
  });
  console.log("Created presidential poll, slug:", pollSlug);

  console.log("\n=== Done. ===");
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
