/**
 * CIPE CONSULTATION domain -- adversarial database-level security test
 * (migration 0079). Mirrors scripts/test-cipe-immutability-adversarial.ts
 * for the POLL domain: connects with the app's own DB credentials and
 * attempts every prohibited operation directly via SQL, bypassing tRPC
 * entirely. Uses a dedicated, clearly-labelled isDemo=true scratch
 * consultation -- never one of the 6 real live consultations.
 *
 * Run manually: npx tsx scripts/test-cipe-consultation-adversarial.ts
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

  const [anyUser] = ((await db.execute(sql`SELECT id FROM users LIMIT 1;`)) as any).rows;

  const scratchSlug = "cipe-consultation-selftest-scratch";
  let [scratch] = ((await db.execute(sql`SELECT id FROM consultations WHERE slug = ${scratchSlug};`)) as any).rows;
  if (!scratch) {
    [scratch] = ((await db.execute(sql`
      INSERT INTO consultations (slug, title, mode, "isDemo", status, "verifiedIssuerName", "mandateSource", "governanceApprovalRef", "creatorId")
      VALUES (${scratchSlug}, 'CIPE Consultation Self-Test Scratch', 'official_consultation', true, 'open',
        'HAKI Platform Engineering', 'Internal self-test fixture', 'SELFTEST-REF', ${anyUser.id})
      RETURNING id;
    `)) as any).rows;
    console.log(`Created scratch consultation id=${scratch.id}`);
  } else {
    console.log(`Reusing existing scratch consultation id=${scratch.id}`);
  }

  console.log("\n=== 1. Direct database-level tamper attempts (bypassing the app/UI entirely) ===\n");

  const [insertedResponse] = ((await db.execute(sql`
    INSERT INTO participation_responses ("consultationId", "consentGiven", "isAnonymous")
    VALUES (${scratch.id}, true, true) RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a submitted participation response directly via SQL",
    sql`UPDATE participation_responses SET "consentGiven" = false WHERE id = ${insertedResponse.id};`);
  await expectBlocked(db, "DELETE a submitted participation response directly via SQL",
    sql`DELETE FROM participation_responses WHERE id = ${insertedResponse.id};`);

  const [insertedReceipt] = ((await db.execute(sql`
    INSERT INTO response_receipts ("responseId", "receiptCode") VALUES (${insertedResponse.id}, 'SELFTEST-RECEIPT') RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a response receipt directly via SQL",
    sql`UPDATE response_receipts SET "receiptCode" = 'TAMPERED' WHERE id = ${insertedReceipt.id};`);
  await expectBlocked(db, "DELETE a response receipt directly via SQL",
    sql`DELETE FROM response_receipts WHERE id = ${insertedReceipt.id};`);

  const [insertedMemo] = ((await db.execute(sql`
    INSERT INTO cipe_memoranda ("consultationId", "submitterName", title, "executiveSummary")
    VALUES (${scratch.id}, 'Self-Test Submitter', 'Self-test memorandum', 'Self-test summary') RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a submitted memorandum directly via SQL",
    sql`UPDATE cipe_memoranda SET "executiveSummary" = 'TAMPERED' WHERE id = ${insertedMemo.id};`);
  await expectBlocked(db, "DELETE a submitted memorandum directly via SQL",
    sql`DELETE FROM cipe_memoranda WHERE id = ${insertedMemo.id};`);

  const [insertedAgg] = ((await db.execute(sql`
    INSERT INTO aggregate_publications ("consultationId", "aggregateJson", "responseCount")
    VALUES (${scratch.id}, '[]'::json, 1) RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a published aggregate directly via SQL",
    sql`UPDATE aggregate_publications SET "responseCount" = 999 WHERE id = ${insertedAgg.id};`);
  await expectBlocked(db, "DELETE a published aggregate directly via SQL",
    sql`DELETE FROM aggregate_publications WHERE id = ${insertedAgg.id};`);

  await expectBlocked(db, "DELETE a consultation directly via SQL",
    sql`DELETE FROM consultations WHERE id = ${scratch.id};`);

  console.log("\n=== 2. Legitimate operations must still work (the trigger must be surgical) ===\n");

  try {
    const before = ((await db.execute(sql`SELECT "memorandaCount" FROM consultations WHERE id = ${scratch.id};`)) as any).rows[0];
    await db.execute(sql`UPDATE consultations SET "memorandaCount" = "memorandaCount" + 1 WHERE id = ${scratch.id};`);
    const after = ((await db.execute(sql`SELECT "memorandaCount" FROM consultations WHERE id = ${scratch.id};`)) as any).rows[0];
    record("Legitimate UPDATE of consultations.memorandaCount still succeeds", after.memorandaCount === before.memorandaCount + 1);
  } catch (e: any) {
    record("Legitimate UPDATE of consultations.memorandaCount still succeeds", false, String(e?.message ?? e));
  }

  try {
    const [inserted] = ((await db.execute(sql`
      INSERT INTO participation_responses ("consultationId", "consentGiven", "isAnonymous")
      VALUES (${scratch.id}, true, true) RETURNING id, "integrityHash";
    `)) as any).rows;
    record("Legitimate INSERT of a new participation response still succeeds", !!inserted?.id);
    record("New response gets a real Postgres-computed integrityHash (not app-supplied, not null)", typeof inserted.integrityHash === "string" && inserted.integrityHash.length === 64);
  } catch (e: any) {
    record("Legitimate INSERT of a new participation response still succeeds", false, String(e?.message ?? e));
  }

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  if (fail > 0) process.exit(1);
  process.exit(0);
}
main().catch((e) => { console.error("SCRIPT FAILED:", e); process.exit(1); });
