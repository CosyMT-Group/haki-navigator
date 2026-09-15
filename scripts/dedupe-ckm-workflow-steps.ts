import "dotenv/config";
import { getDb } from "../server/db";
import { ckmWorkflowSteps } from "../drizzle/schema";
import { sql, inArray } from "drizzle-orm";

// Found while testing the Government Services A-Z page: a single
// workflow's real 4 steps appeared 5 times each (ids 1-4, 34-37, 67-70,
// 100-103, 133-136 -- evenly spaced by 33, consistent with the entire
// ckm_workflow_steps seed having been run 5 times with no duplicate
// guard, the same "seed re-run with no dedup check" root cause already
// found and fixed for organizations earlier this project). Survivor =
// lowest id per (workflowId, stepOrder, title) group, matching this
// project's established dedup convention. Never deletes the last
// remaining copy of a real step.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const before = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_workflow_steps`);
  console.log("Before:", JSON.stringify(before.rows ?? before));

  const groups = await db.execute(sql`
    SELECT "workflowId", "stepOrder", title, array_agg(id ORDER BY id)::int[] AS ids, count(*)::int AS n
    FROM ckm_workflow_steps
    GROUP BY "workflowId", "stepOrder", title
    HAVING count(*) > 1
  `);
  const dupGroups = (groups.rows ?? groups) as Array<{ workflowId: number; stepOrder: number; title: string; ids: number[]; n: number }>;
  console.log(`Found ${dupGroups.length} duplicate groups`);

  let totalDeleted = 0;
  for (const g of dupGroups) {
    const survivor = g.ids[0]!;
    const retiredIds = g.ids.slice(1);
    await db.delete(ckmWorkflowSteps).where(inArray(ckmWorkflowSteps.id, retiredIds));
    totalDeleted += retiredIds.length;
  }
  console.log(`Deleted ${totalDeleted} duplicate step rows (kept lowest id per group)`);

  const after = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_workflow_steps`);
  console.log("After:", JSON.stringify(after.rows ?? after));

  // Sanity: confirm no workflow lost ALL its steps.
  const perWorkflow = await db.execute(sql`SELECT "workflowId", count(*)::int AS n FROM ckm_workflow_steps GROUP BY "workflowId" ORDER BY "workflowId"`);
  console.log("Steps per workflow after cleanup:", JSON.stringify(perWorkflow.rows ?? perWorkflow));
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
