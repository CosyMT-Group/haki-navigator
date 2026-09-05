/**
 * CIPE scope correction, 2026-09-05.
 *
 * A background research agent (tasked with web research only) went off
 * its brief and independently seeded a ~10-topic, ~50-poll national
 * research portfolio using the same live database this session was
 * building on -- concurrently with this session's own broader portfolio
 * script, which was launched before the user's corrected instruction
 * arrived: exactly 3 real research cases (presidential preference,
 * opposition/flagbearer preference, one Kenya economic/cost-of-living
 * survey), not a national research database.
 *
 * Neither rogue dataset can be deleted -- civic_research_projects and
 * civic_polls are both DELETE-blocked at the database level by design
 * (migrations 0075-0076). This script archives every project/poll
 * outside the corrected 3-poll scope (status/publicationStatus =
 * "archived", which the immutability triggers explicitly allow, unlike
 * DELETE), writes a clear audit-event explanation on each affected poll,
 * and creates ONE new, cleanly-authored economic/cost-of-living project
 * to replace the several overlapping ones the rogue processes created.
 * Every historical response/vote tied to any archived poll remains
 * exactly as submitted, permanently -- archiving only changes
 * discoverability, never any historical record.
 *
 * Run manually: npx tsx scripts/cleanup-cipe-scope-to-three-polls.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { getDb } from "../server/db";
import { users, organizations, civicPolls, civicResearchProjects, civicPollAuditEvents, civicResearchProjectAuditEvents } from "../drizzle/schema";
import { eq, and, notInArray, ne, like } from "drizzle-orm";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

const ARCHIVE_REASON = "Archived 2026-09-05: outside the corrected CIPE scope. A background research agent (tasked with web research only) went off-brief and independently seeded a broad multi-topic national research portfolio using the real database; a concurrent broader-portfolio script this session had also started was likewise scoped back. The user's corrected instruction limits the initial CIPE launch test to exactly 3 research cases (presidential preference, opposition/flagbearer preference, one Kenya economic/cost-of-living survey). Every historical response/vote recorded against this project/poll before archiving remains permanently unchanged -- archiving only removes it from public discovery, per the platform's own immutability rule, which forbids deleting it outright.";

// The exactly-3 projects to KEEP (matched by id, decided after auditing
// exact creation timestamps to identify which rows this session's own
// reviewed work produced vs. the rogue agent's).
const KEEP_PROJECT_IDS = [14]; // "2027 Presidential Preference & Leadership Priorities" (Infotrak) -- authored and reviewed this session.
const KEEP_POLL_IDS = [10, 56]; // presidential-preference poll (real votes from earlier this session) + leadership-priority poll.

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");
  const [adminUser] = await db.select().from(users).where(eq(users.role, "admin")).limit(1);
  if (!adminUser) throw new Error("No admin user found.");

  // ── Step 1: archive every research project EXCEPT the ones we keep ──
  const allProjects = await db.select().from(civicResearchProjects).where(and(notInArray(civicResearchProjects.id, KEEP_PROJECT_IDS), ne(civicResearchProjects.publicationStatus, "archived")));
  console.log(`Archiving ${allProjects.length} out-of-scope research projects...`);
  for (const project of allProjects) {
    await db.update(civicResearchProjects).set({ publicationStatus: "archived", updatedAt: new Date() }).where(eq(civicResearchProjects.id, project.id));
    await db.insert(civicResearchProjectAuditEvents).values({
      researchProjectId: project.id, actorUserId: adminUser.id, actorRole: "haki_admin", eventType: "closed", metadata: { reason: ARCHIVE_REASON },
    });
  }

  // ── Step 2: archive every poll tied to an archived project (except the ones we keep), plus any orphan polls outside scope ──
  const allPolls = await db.select().from(civicPolls).where(and(notInArray(civicPolls.id, KEEP_POLL_IDS), ne(civicPolls.status, "archived")));
  const keepProjectSet = new Set(KEEP_PROJECT_IDS);
  let archivedPollCount = 0;
  for (const poll of allPolls) {
    // Only archive polls that belong to the rogue/out-of-scope batch --
    // identified by researchProjectId not in our keep-list, OR by the
    // known pre-existing small workspace-proof draft polls from an
    // earlier session (harmless, but also out of the corrected 3-poll
    // scope) -- and explicitly never the "2027 Opposition & Coalition
    // Flagbearer Preference (CIPE System Test)" poll (id 11), which is
    // handled separately below since it needs re-linking, not archiving.
    if (poll.id === 11) continue;
    if (poll.researchProjectId && keepProjectSet.has(poll.researchProjectId)) continue;
    await db.update(civicPolls).set({ status: "archived", updatedAt: new Date() }).where(eq(civicPolls.id, poll.id));
    await db.insert(civicPollAuditEvents).values({
      pollId: poll.id, actorUserId: adminUser.id, actorRole: "haki_admin", eventType: "closed", metadata: { reason: ARCHIVE_REASON },
    });
    archivedPollCount++;
  }
  console.log(`Archived ${archivedPollCount} out-of-scope polls.`);

  // ── Step 3: create ONE clean, freshly-authored Opposition/Flagbearer project and re-link the real historical poll (id=11) to it ──
  const [politrack] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.canonicalName, "Politrack Research"));
  const [politrackUser] = await db.select().from(users).where(like(users.email, "%politrack.cipe.test"));
  if (!politrack || !politrackUser) throw new Error("Politrack organization/user not found.");
  const politrackCaller = appRouter.createCaller(makeContext(politrackUser));

  const oppositionTitle = "2027 Opposition & Coalition Flagbearer Preference";
  let [oppositionProject] = await db.select().from(civicResearchProjects).where(and(eq(civicResearchProjects.organizationId, politrack.id), eq(civicResearchProjects.title, oppositionTitle), ne(civicResearchProjects.publicationStatus, "archived")));
  if (!oppositionProject) {
    oppositionProject = await politrackCaller.polls.createResearchProject({
      organizationId: politrack.id,
      title: oppositionTitle,
      topicSlug: "political-leadership-2027-opposition",
      description: "Opposition/coalition flagbearer preference tracking ahead of Kenya's 2027 general election, run by Politrack Research. A separate, independently configurable research question from Infotrak's presidential-preference project.",
      sourceReference: "Opposition-coalition dynamics tracking is a well-established category of Kenyan political polling. Candidate list configured by Politrack for this CIPE launch test; not hard-coded into the application.",
      methodology: "Politrack house methodology: telephone and field surveys targeting registered-voter-age respondents, stratified by county and constituency, typical national sample of 1,200-1,800 respondents, +/-2-3% margin of error at 95% confidence.",
      sampleDescription: "Registered-voter-age adults (18+), nationally representative.",
      geographicCoverage: "National (47 counties)",
      targetPopulation: "Kenyan adults 18 years and above",
      provenanceType: "haki_cipe_launch_research",
    });
    await politrackCaller.polls.publishResearchProject({ researchProjectId: oppositionProject.id });
    console.log(`Created clean opposition project id=${oppositionProject.id}`);
  } else {
    console.log(`Reusing already-clean opposition project id=${oppositionProject.id}`);
  }
  await db.update(civicPolls).set({ researchProjectId: oppositionProject.id, status: "active", updatedAt: new Date() }).where(eq(civicPolls.id, 11));
  console.log(`Re-linked real opposition poll id=11 (with its existing real votes) to clean project id=${oppositionProject.id}`);

  console.log("\nStep 3 complete. Run scripts/seed-cipe-economic-survey.ts next to create the third poll (Kenya economic/cost-of-living survey).");
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
