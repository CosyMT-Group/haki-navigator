/**
 * CIPE Immutable Voting -- adversarial database-level security test.
 *
 * Connects with the EXACT SAME credentials/role the application itself
 * uses (process.env.DATABASE_URL via getDb()) and attempts every
 * prohibited operation the constitutional mandate names, directly via SQL
 * -- bypassing the tRPC API/UI entirely. Every attempt below MUST fail.
 * Then proves legitimate reads/inserts still work (the trigger must be
 * surgical, not a blanket lockout).
 *
 * Uses its own dedicated, clearly-labelled isDemo=true scratch poll for the
 * "legitimate insert still works" check -- never a real production poll.
 * (An earlier draft of this script mistakenly inserted one throwaway
 * response into real poll id=2 before this was fixed; since the row is now
 * permanent by design, it is documented in PROJECT_STATE.md rather than
 * worked around.)
 *
 * Run manually: npx tsx scripts/test-cipe-immutability-adversarial.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

let pass = 0;
let fail = 0;

function record(label: string, ok: boolean, detail?: string) {
  if (ok) { pass++; console.log(`  PASS  ${label}`); }
  else { fail++; console.log(`  FAIL  ${label}${detail ? " -- " + detail : ""}`); }
}

async function expectBlocked(db: any, label: string, query: any) {
  try {
    await db.execute(query);
    record(label, false, "operation SUCCEEDED -- it should have been rejected");
  } catch (e: any) {
    const fullMsg = `${e?.message ?? ""} ${e?.cause?.message ?? ""} ${e?.cause?.cause?.message ?? ""}`;
    const isImmutabilityBlock = fullMsg.includes("HAKI_IMMUTABLE_RECORD");
    record(label, isImmutabilityBlock, isImmutabilityBlock ? undefined : `blocked, but NOT by the expected trigger (got: ${fullMsg.slice(0, 300)})`);
  }
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  const orgCount = ((sanity as any).rows ?? sanity)[0].n;
  if (orgCount < 100) throw new Error(`Wrong database (organizations=${orgCount})`);

  // Dedicated scratch poll for this script only -- idempotent (reused on
  // re-runs via its fixed slug, never a real production poll).
  const scratchSlug = "cipe-immutability-selftest-scratch";
  let [scratchPoll] = ((await db.execute(sql`SELECT id FROM civic_polls WHERE slug = ${scratchSlug};`)) as any).rows;
  if (!scratchPoll) {
    [scratchPoll] = ((await db.execute(sql`
      INSERT INTO civic_polls (slug, title, "organizationName", "organizationType", "whyItMatters", "essentialBackground", category, question, "optionsJson", "isDemo", status)
      VALUES (${scratchSlug}, 'CIPE Immutability Self-Test Scratch Poll', 'HAKI Platform Engineering', 'other',
        'Internal self-test fixture for the immutable-voting security test suite. Not a real research project.',
        'Created automatically by scripts/test-cipe-immutability-adversarial.ts to verify trigger behavior without touching any real research organization''s data.',
        'System Test', 'Self-test question', '[{"id":"a","label":"Option A"},{"id":"b","label":"Option B"}]'::json, true, 'active')
      RETURNING id;
    `)) as any).rows;
    console.log(`Created scratch poll id=${scratchPoll.id}`);
  } else {
    console.log(`Reusing existing scratch poll id=${scratchPoll.id}`);
  }

  console.log("\n=== 1. Direct database-level tamper attempts (bypassing the app/UI entirely) ===\n");

  const [existingResponse] = ((await db.execute(sql`SELECT id, "pollId" FROM civic_poll_responses LIMIT 1;`)) as any).rows;
  await expectBlocked(db, "UPDATE a submitted response's voteId directly via SQL",
    sql`UPDATE civic_poll_responses SET "voteId" = 'tampered' WHERE id = ${existingResponse.id};`);
  await expectBlocked(db, "DELETE a submitted response directly via SQL",
    sql`DELETE FROM civic_poll_responses WHERE id = ${existingResponse.id};`);

  const [existingReceipt] = ((await db.execute(sql`SELECT id FROM civic_poll_receipts LIMIT 1;`)) as any).rows;
  await expectBlocked(db, "UPDATE a response receipt directly via SQL",
    sql`UPDATE civic_poll_receipts SET "receiptCode" = 'TAMPERED' WHERE id = ${existingReceipt.id};`);
  await expectBlocked(db, "DELETE a response receipt directly via SQL",
    sql`DELETE FROM civic_poll_receipts WHERE id = ${existingReceipt.id};`);

  // Insert a throwaway aggregate on the SCRATCH poll (not a real one) to
  // prove aggregate mutation is blocked.
  const [insertedAgg] = ((await db.execute(sql`
    INSERT INTO civic_poll_aggregates ("pollId", "totalResponses", "distributionJson", "topDriversJson", "regionalBreakdownJson")
    VALUES (${scratchPoll.id}, 1, '[]'::json, '[]'::json, '[]'::json) RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a published aggregate result directly via SQL",
    sql`UPDATE civic_poll_aggregates SET "totalResponses" = 999 WHERE id = ${insertedAgg.id};`);
  await expectBlocked(db, "DELETE a published aggregate result directly via SQL",
    sql`DELETE FROM civic_poll_aggregates WHERE id = ${insertedAgg.id};`);

  await expectBlocked(db, "DELETE an entire research project (poll) directly via SQL",
    sql`DELETE FROM civic_polls WHERE id = ${scratchPoll.id};`);

  console.log("\n=== 2. Legitimate operations must still work (the trigger must be surgical) ===\n");

  try {
    const before = ((await db.execute(sql`SELECT "totalResponses" FROM civic_polls WHERE id = ${scratchPoll.id};`)) as any).rows[0];
    await db.execute(sql`UPDATE civic_polls SET "totalResponses" = "totalResponses" + 1 WHERE id = ${scratchPoll.id};`);
    const after = ((await db.execute(sql`SELECT "totalResponses" FROM civic_polls WHERE id = ${scratchPoll.id};`)) as any).rows[0];
    record("Legitimate UPDATE of civic_polls.totalResponses still succeeds", after.totalResponses === before.totalResponses + 1);
  } catch (e: any) {
    record("Legitimate UPDATE of civic_polls.totalResponses still succeeds", false, String(e?.message ?? e));
  }

  try {
    const [inserted] = ((await db.execute(sql`
      INSERT INTO civic_poll_responses ("pollId", "voteId", "isAnonymous", "consentGiven")
      VALUES (${scratchPoll.id}, 'a', true, true) RETURNING id, "integrityHash";
    `)) as any).rows;
    record("Legitimate INSERT of a new response still succeeds", !!inserted?.id);
    record("New response gets a real Postgres-computed integrityHash (not app-supplied, not null)", typeof inserted.integrityHash === "string" && inserted.integrityHash.length === 64);
  } catch (e: any) {
    record("Legitimate INSERT of a new response still succeeds", false, String(e?.message ?? e));
  }

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  if (fail > 0) process.exit(1);
  process.exit(0);
}
main().catch((e) => { console.error("SCRIPT FAILED:", e); process.exit(1); });
