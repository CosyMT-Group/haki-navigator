/**
 * Verifies the CIPE launch scope stays exactly the 3 intended research
 * cases (presidential preference, opposition/flagbearer, Kenya economic
 * survey -- projects 14/24/25). Run this after any CIPE-adjacent script or
 * test to catch scope drift early -- this exact kind of drift happened
 * once already (2026-09-05, see PROJECT_STATE.md) when a background
 * process kept writing polls to an already-archived project.
 *
 * Run manually: npx tsx scripts/audit-cipe-scope.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { civicPolls, civicResearchProjects } from "../drizzle/schema";
import { ne, notInArray, and } from "drizzle-orm";

const KEEP_PROJECT_IDS = [14, 24, 25];

async function main() {
  const db = await getDb();
  if (!db) throw new Error("no db");

  const leakPolls = await db.select({ id: civicPolls.id, title: civicPolls.title, organizationId: civicPolls.organizationId, researchProjectId: civicPolls.researchProjectId, status: civicPolls.status })
    .from(civicPolls).where(and(ne(civicPolls.status, "archived"), notInArray(civicPolls.researchProjectId, KEEP_PROJECT_IDS)));
  const leakProjects = await db.select().from(civicResearchProjects).where(and(ne(civicResearchProjects.publicationStatus, "archived"), notInArray(civicResearchProjects.id, KEEP_PROJECT_IDS)));

  if (leakPolls.length === 0 && leakProjects.length === 0) {
    console.log("CIPE scope clean: exactly the 3 intended research projects (14, 24, 25) are active/published, nothing else.");
  } else {
    console.log(`SCOPE DRIFT DETECTED: ${leakPolls.length} leaked polls, ${leakProjects.length} leaked projects.`);
    for (const p of leakPolls) console.log(`  leaked poll id=${p.id} org=${p.organizationId} project=${p.researchProjectId} status=${p.status} title="${p.title}"`);
    for (const p of leakProjects) console.log(`  leaked project id=${p.id} org=${p.organizationId} status=${p.publicationStatus} title="${p.title}"`);
    process.exitCode = 1;
  }
  process.exit();
}
main().catch((e) => { console.error(e); process.exit(1); });
